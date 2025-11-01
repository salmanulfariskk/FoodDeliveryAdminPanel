import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from '@/components/ui/button-group';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { SearchIcon } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import z from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { LoadingSwap } from '@/components/ui/loading-swap';
import { PlusIcon } from 'lucide-react';
import useConfirm from '@/hooks/use-confirm';

function Pagination({ page, totalPages, onPage }) {
  const pages = [];
  for (let i = 1; i <= totalPages; i++) pages.push(i);
  return (
    <div className='flex items-center gap-2 mt-3'>
      <Button
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
        variant={'outline'}
      >
        Prev
      </Button>
      {pages.map(p => (
        <Button
          key={p}
          onClick={() => onPage(p)}
          variant={'ghost'}
          className={cn(p === page && 'bg-blue-600 text-white')}
        >
          {p}
        </Button>
      ))}
      <Button
        disabled={page >= totalPages}
        onClick={() => onPage(page + 1)}
        variant={'outline'}
      >
        Next
      </Button>
    </div>
  );
}

export default function CategoriesPage() {
  const [list, setList] = useState([]);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(10);
  const [pageInfo, setPageInfo] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    limit: 10,
  });

  const fetch = useCallback(
    (page = 1, l = limit, query = q) => {
      const params = { page, limit: l };
      if (query !== undefined && query !== '') params.q = query;
      return api
        .get('/categories', { params })
        .then(r => {
          const payload = r.data;
          const arr = Array.isArray(payload)
            ? payload
            : Array.isArray(payload?.data)
            ? payload.data
            : [];
          setList(arr);
          if (payload?.page)
            setPageInfo({
              page: payload.page,
              totalPages: payload.totalPages ?? 1,
              total: payload.total ?? arr.length,
              limit: l,
            });
          else
            setPageInfo(prev => ({
              ...prev,
              page: 1,
              totalPages: 1,
              total: arr.length,
              limit: l,
            }));
        })
        .catch(console.error);
    },
    [limit, q]
  );

  useEffect(() => {
    fetch(1, limit, q);
  }, [fetch, limit, q]);

  const handleSearch = () => {
    fetch(1, limit, q);
  };

  const openCreate = () => {
    setCreateDialogOpen(true);
  };

  const openEdit = category => {
    setEditingCategory(category);
  };

  const closeEdit = () => setEditingCategory(null);

  return (
    <div>
      <h1 className='text-2xl font-bold mb-4'>Categories</h1>
      <Card>
        <CardHeader>
          <div className='flex justify-end'>
            <ButtonGroup>
              <ButtonGroup>
                <InputGroup>
                  <InputGroupAddon>
                    <SearchIcon />
                  </InputGroupAddon>
                  <InputGroupInput
                    type='search'
                    placeholder='Search categories'
                    value={q}
                    onChange={e => setQ(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') handleSearch();
                    }}
                  />
                </InputGroup>
                <Button onClick={handleSearch}>Search</Button>
              </ButtonGroup>
              <ButtonGroup>
                <Select
                  value={String(limit)}
                  onValueChange={value => {
                    const n = Number(value);
                    setLimit(Number.isNaN(n) ? 10 : n);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='5'>5</SelectItem>
                    <SelectItem value='10'>10</SelectItem>
                    <SelectItem value='25'>25</SelectItem>
                  </SelectContent>
                </Select>
              </ButtonGroup>
              <ButtonGroupSeparator />
              <ButtonGroup>
                <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={openCreate}>
                      <PlusIcon /> Create
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className='text-xl font-bold'>
                        Create category
                      </DialogTitle>
                    </DialogHeader>
                    <UpsertCategoryForm
                      refetch={() => fetch(1, limit, q)}
                      onClose={() => setCreateDialogOpen(false)}
                    />
                  </DialogContent>
                </Dialog>
              </ButtonGroup>
            </ButtonGroup>
          </div>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3}>Nothing show</TableCell>
                </TableRow>
              )}
              {list?.map(c => (
                <TableRow key={c._id}>
                  <TableCell>{c.name}</TableCell>
                  <TableCell>{c.description}</TableCell>
                  <TableCell>
                    <div className='flex gap-1'>
                      {/* Edit dialog: controlled by editingCategory */}
                      <Dialog open={editingCategory?._id === c._id} onOpenChange={open => { if (!open) closeEdit(); }}>
                        <DialogTrigger asChild>
                          <Button size={'sm'} onClick={() => openEdit(c)}>
                            Edit
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle className='text-xl font-bold'>
                              Update category
                            </DialogTitle>
                          </DialogHeader>
                          <UpsertCategoryForm
                            category={c}
                            refetch={() => fetch(1, limit, q)}
                            onClose={() => closeEdit()}
                          />
                        </DialogContent>
                      </Dialog>

                      <DeleteButton
                        categoryId={c._id}
                        refetch={() => fetch(1, limit, q)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>

        <CardFooter>
          <Pagination
            page={pageInfo.page}
            totalPages={pageInfo.totalPages}
            onPage={p => fetch(p, pageInfo.limit, q)}
          />
        </CardFooter>
      </Card>
    </div>
  );
}

function DeleteButton({ categoryId, refetch }) {
  const [DialogComponent, confirmDelete] = useConfirm(
    'Are you sure?',
    'This action cannot be undone. This will permanently delete the category and remove the data from our servers.'
  );

  return (
    <>
      <Button
        onClick={async () => {
          if (!(await confirmDelete())) return;
          try {
            await api.delete(`/categories/${categoryId}`);
            if (typeof refetch === 'function') refetch();
          } catch (err) {
            console.error('Delete failed', err);
            alert(err?.response?.data?.error || err?.message || 'Delete failed');
          }
        }}
        size={'sm'}
        variant={'destructive'}
      >
        Delete
      </Button>
      <DialogComponent />
    </>
  );
}

const schema = z.object({
  name: z.string().nonempty(),
  description: z.string().nullable(),
});

function UpsertCategoryForm({ category, refetch, onClose }) {
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: category ?? { name: '', description: '' },
  });

  useEffect(() => {
    if (category != null) {
      form.reset(category);
    } else {
      form.reset({ name: '', description: '' });
    }
  }, [form, category]);

  async function submit(data) {
    try {
      if (category != null) await api.put(`/categories/${category._id}`, data);
      else await api.post('/categories', data);
      form.reset();
      if (typeof refetch === 'function') await refetch();
      onClose?.();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || err.message || 'Failed to save');
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className='space-y-4'>
        <FormField
          name='name'
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          name='description'
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type='submit'
          disabled={form.formState.isSubmitting}
          className='w-full'
        >
          <LoadingSwap isLoading={form.formState.isSubmitting}>
            {category != null ? 'Update' : 'Create'}
          </LoadingSwap>
        </Button>
      </form>
    </Form>
  );
}