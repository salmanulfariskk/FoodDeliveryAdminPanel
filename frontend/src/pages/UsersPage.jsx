import React, { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { LoadingSwap } from '@/components/ui/loading-swap';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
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
import useConfirm from '@/hooks/use-confirm';
import { SearchIcon } from 'lucide-react';
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from '@/components/ui/button-group';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { PlusIcon } from 'lucide-react';

function normalizeListResponse(res) {
  if (!res) return { items: [], pageInfo: undefined };
  const payload = res.data;
  if (Array.isArray(payload)) return { items: payload, pageInfo: undefined };
  if (payload && Array.isArray(payload.data)) {
    return {
      items: payload.data,
      pageInfo: {
        page: payload.page ?? 1,
        totalPages: payload.totalPages ?? 1,
        total: payload.total ?? payload.data.length,
        limit: payload.limit ?? undefined,
      },
    };
  }
  return { items: [], pageInfo: undefined };
}

function Pagination({ page, totalPages, onPage }) {
  const pages = [];
  for (let i = 1; i <= totalPages; i++) pages.push(i);
  return (
    <div className="flex items-center gap-2 mt-3">
      <Button disabled={page <= 1} onClick={() => onPage(page - 1)} variant="outline">
        Prev
      </Button>
      {pages.map(p => (
        <Button
          key={p}
          onClick={() => onPage(p)}
          variant="ghost"
          className={p === page ? 'bg-blue-600 text-white' : ''}
        >
          {p}
        </Button>
      ))}
      <Button disabled={page >= totalPages} onClick={() => onPage(page + 1)} variant="outline">
        Next
      </Button>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState([]);

  const [q, setQ] = useState('');
  const [pageInfo, setPageInfo] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    limit: 10,
  });

  const [editId, setEditId] = useState(null);
  const [createUserDialogOpen, setCreateUserDialogOpen] = useState(false);
  const [updateUserDialogOpen, setUpdateUserDialogOpen] = useState(false);

  const fetch = useCallback(
    (page = 1, limit = pageInfo.limit, query = q) => {
      const params = { page, limit };
      if (query && query.trim() !== '') params.q = query.trim();
      return api
        .get('/users', { params })
        .then(r => {
          const { items, pageInfo: pi } = normalizeListResponse(r);
          setUsers(items);
          if (pi) {
            setPageInfo(prev => ({
              ...prev,
              page: pi.page,
              totalPages: pi.totalPages,
              total: pi.total,
              limit: pi.limit ?? prev.limit,
            }));
          } else {
            setPageInfo(prev => ({
              ...prev,
              page: 1,
              totalPages: 1,
              total: items.length,
            }));
          }
        })
        .catch(console.error);
    },
    []
  );

  useEffect(() => {
    fetch(1, pageInfo.limit, q);
  }, []);

  const handleSearch = () => {
    fetch(1, pageInfo.limit, q);
  };

  const handleLimitChange = value => {
    const numeric = Number(value) || 10;
    setPageInfo(prev => ({ ...prev, limit: numeric }));
    fetch(1, numeric, q);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Users</h1>

      <div className="flex justify-between items-center gap-4 mb-4">
        <div className="flex-1 max-w-md">
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              placeholder="Search users (name/email/mobile)..."
              value={q}
              onChange={e => setQ(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleSearch();
              }}
            />
          </InputGroup>
        </div>

        <div className="flex items-center gap-2">
          <ButtonGroup className="gap-2">
            <Button onClick={() => handleSearch()}>Search</Button>
            <Button onClick={() => { setQ(''); fetch(1, pageInfo.limit, ''); }}>Clear</Button>
          </ButtonGroup>

          <div className="ml-2">
            <Select value={String(pageInfo.limit)} onValueChange={handleLimitChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Dialog open={createUserDialogOpen} onOpenChange={setCreateUserDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => setCreateUserDialogOpen(true)}>
                  <PlusIcon /> Create user
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create user</DialogTitle>
                </DialogHeader>
                <UsersForm
                  refetch={() => fetch(1, pageInfo.limit, q)}
                  onClose={() => setCreateUserDialogOpen(false)}
                  setEditId={setEditId}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <Card className="mt-2">
        <CardHeader>
          <CardTitle>Users</CardTitle>
          <CardDescription>{`Total: ${pageInfo.total}`}</CardDescription>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4}>Nothing to show</TableCell>
                </TableRow>
              )}
              {users?.map(u => (
                <TableRow key={u._id}>
                  <TableCell>{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.mobile}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Dialog open={updateUserDialogOpen && editId === u._id} onOpenChange={open => { if (!open) setEditId(null); setUpdateUserDialogOpen(open); }}>
                        <DialogTrigger asChild>
                          <Button
                            onClick={() => {
                              setEditId(u._id);
                              setUpdateUserDialogOpen(true);
                            }}
                            size={'sm'}
                          >
                            Edit
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Update user</DialogTitle>
                          </DialogHeader>
                          <UsersForm
                            defaultValues={users.find(item => item._id === editId)}
                            editId={editId}
                            setEditId={setEditId}
                            refetch={() => fetch(1, pageInfo.limit, q)}
                            onClose={() => setUpdateUserDialogOpen(false)}
                          />
                        </DialogContent>
                      </Dialog>

                      <DeleteUserButton userId={u._id} refetch={() => fetch(pageInfo.page, pageInfo.limit, q)} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>

        <div className="p-4">
          <Pagination
            page={pageInfo.page}
            totalPages={pageInfo.totalPages}
            onPage={p => fetch(p, pageInfo.limit, q)}
          />
        </div>
      </Card>
    </div>
  );
}

function DeleteUserButton({ userId, refetch }) {
  const [Dialog, confirmDelete] = useConfirm(
    'Are you sure',
    'This will permanently delete the user and cannot be undone.'
  );
  return (
    <>
      <Button
        onClick={async () => {
          if (!(await confirmDelete('Delete user?'))) return;
          try {
            await api.delete(`/users/${userId}`);
            if (typeof refetch === 'function') refetch();
          } catch (err) {
            console.error(err);
            alert(err?.response?.data?.error || err?.message || 'Delete failed');
          }
        }}
        size={'sm'}
        variant={'destructive'}
      >
        Delete
      </Button>
      <Dialog />
    </>
  );
}

const schema = z.object({
  name: z.string().nonempty(),
  email: z.string().email().nonempty(),
  mobile: z.union([z.string().nonempty(), z.number()]).transform(val => String(val)),
});

function UsersForm({ defaultValues, editId, setEditId, refetch, onClose }) {
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues:
      defaultValues ?? {
        name: '',
        email: '',
        mobile: '',
      },
  });

  useEffect(() => {
    if (defaultValues != null) {
      form.reset({ ...defaultValues, mobile: String(defaultValues.mobile ?? '') });
    } else {
      form.reset({ name: '', email: '', mobile: '' });
    }
  }, [defaultValues]);

  async function submit(data) {
    try {
      const payload = { ...data, mobile: String(data.mobile ?? '') };
      if (editId != null) {
        await api.put(`/users/${editId}`, payload);
      } else {
        await api.post('/users', payload);
      }
      setEditId?.(null);
      if (typeof refetch === 'function') await refetch();
      form.reset();
      onClose?.();
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.error || err?.message || 'Failed to save user');
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="space-y-4">
        <FormField
          name="name"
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
          name="email"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          name="mobile"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mobile</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          <LoadingSwap isLoading={form.formState.isSubmitting}>{editId ? 'Update user' : 'Add user'}</LoadingSwap>
        </Button>
      </form>
    </Form>
  );
}