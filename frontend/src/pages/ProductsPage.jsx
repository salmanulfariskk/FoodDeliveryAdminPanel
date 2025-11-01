import React, { useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { z } from 'zod';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
} from '@/components/ui/button-group';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { SearchIcon, PlusIcon, UploadIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  FileUpload,
  FileUploadDropzone,
  FileUploadItem,
  FileUploadItemDelete,
  FileUploadItemMetadata,
  FileUploadItemPreview,
  FileUploadList,
  FileUploadTrigger,
} from '@/components/ui/file-upload';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { LoadingSwap } from '@/components/ui/loading-swap';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(10);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const fetch = useCallback(
    (opts = {}) => {
      const params = {};
      if (opts.q !== undefined) params.q = opts.q;
      if (opts.limit !== undefined) params.limit = opts.limit;
      return api
        .get('/products', { params })
        .then(res => {
          const productsArray = Array.isArray(res.data)
            ? res.data
            : Array.isArray(res.data?.data)
            ? res.data.data
            : [];
          setProducts(productsArray);
        })
        .catch(console.error);
    },
    []
  );

  useEffect(() => {
    fetch({ q: '', limit });
  }, [fetch, limit]);

  const handleSearch = () => {
    fetch({ q: query, limit });
  };

  return (
    <div>
      <h1 className='text-2xl font-bold mb-4'>Products</h1>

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
                    placeholder='Search products...'
                    value={query}
                    onChange={e => setQuery(e.target.value)}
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
                    const num = Number(value);
                    setLimit(Number.isNaN(num) ? 10 : num);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder='Limit' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={'5'}>5</SelectItem>
                    <SelectItem value={'10'}>10</SelectItem>
                    <SelectItem value={'25'}>25</SelectItem>
                  </SelectContent>
                </Select>
              </ButtonGroup>
              <ButtonGroupSeparator />
              <ButtonGroup>
                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={() => setIsCreateOpen(true)}>
                      <PlusIcon /> Create product
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className='text-xl font-bold'>
                        Create product
                      </DialogTitle>
                    </DialogHeader>
                    <ProductsForm
                      refetch={() => fetch({ q: query, limit })}
                      onClose={() => setIsCreateOpen(false)}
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
                <TableHead>Image</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5}>Nothing to show</TableCell>
                </TableRow>
              )}
              {products?.map(product => (
                <TableRow key={product._id}>
                  <TableCell>
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        style={{
                          width: 60,
                          height: 60,
                          objectFit: 'cover',
                          borderRadius: 8,
                          background: '#f3f3f3',
                        }}
                        onError={e => {
                          try {
                            e.target.src = '/placeholder.png';
                          } catch (err) {
                          }
                        }}
                      />
                    ) : (
                      <span>No image</span>
                    )}
                  </TableCell>
                  <TableCell>{product.name}</TableCell>
                  <TableCell>{product.categoryId?.name || ''}</TableCell>
                  <TableCell>
                    <Badge>{product.status}</Badge>
                  </TableCell>
                  <TableCell>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button size={'sm'} variant={'outline'}>
                          Edit
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle className='text-xl font-bold'>
                            Update product
                          </DialogTitle>
                        </DialogHeader>
                        <ProductsForm product={product} refetch={() => fetch({ q: query, limit })} />
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

const schema = z.object({
  name: z.string().nonempty(),
  categoryId: z.string().nonempty(),
  price: z.number().positive().min(1),
  status: z.enum(['active', 'inactive']),
  image: z
    .array(
      z
        .custom()
        .refine(
          file => file && typeof file.type === 'string' && file.type.startsWith('image/'),
          { message: 'Only image files are allowed.' }
        )
    )
    .max(1),
});

function ProductsForm({ product, refetch, onClose }) {
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: product
      ? {
          ...product,
          categoryId: product.categoryId?._id || '',
          price: product.price ?? '',
          image: [],
        }
      : {
          name: '',
          categoryId: '',
          price: '',
          status: 'active',
          image: [],
        },
  });
  const [categories, setCategories] = useState([]);

  const fetchCategories = useCallback(() => {
    api.get('/categories').then(res => {
      const categoriesArray = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      setCategories(categoriesArray);
    });
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  async function submit(data) {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'image' && value != null && Array.isArray(value) && value.length > 0) {
        formData.append('image', value[0]);
      } else {
        formData.append(key, value == null ? '' : String(value));
      }
    });
    try {
      if (product != null) {
        await api.put(`/products/${product._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/products', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }
      form.reset({
        ...form.getValues(),
        image: [],
        price: '',
      });
      if (typeof refetch === 'function') {
        await refetch();
      }
      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (err) {
      console.error('Error submitting product', err);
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
          name='categoryId'
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select
                value={field.value}
                onValueChange={value => field.onChange(value)}
              >
                <FormControl>
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='Select a category' />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map(category => (
                    <SelectItem key={category._id} value={category._id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          name='status'
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select
                value={field.value}
                onValueChange={value => field.onChange(value)}
              >
                <FormControl>
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='Select a status' />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={'active'}>Active</SelectItem>
                  <SelectItem value={'inactive'}>Inactive</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          name='price'
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Price</FormLabel>
              <ButtonGroup className='w-full'>
                <ButtonGroupText>₹</ButtonGroupText>
                <FormControl>
                  <Input
                    type={'number'}
                    {...field}
                    onChange={e => field.onChange(e.target.valueAsNumber)}
                  />
                </FormControl>
              </ButtonGroup>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          name='image'
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Image</FormLabel>
              <FileUpload
                value={field.value}
                onValueChange={field.onChange}
                accept='image/*'
                onFileReject={(_, message) => {
                  form.setError('image', {
                    message,
                  });
                }}
              >
                <FileUploadDropzone>
                  <div className='flex flex-col items-center gap-1 text-center'>
                    <div className='flex items-center justify-center rounded-full border p-2.5'>
                      <UploadIcon className='size-6 text-muted-foreground' />
                    </div>
                    <p className='font-medium text-sm'>
                      Drag & drop images here
                    </p>
                    <p className='text-muted-foreground text-xs'>
                      Or click to browse
                    </p>
                  </div>
                  <FormControl>
                    <FileUploadTrigger asChild>
                      <Button type='button' variant={'outline'}>
                        Browse image
                      </Button>
                    </FileUploadTrigger>
                  </FormControl>
                </FileUploadDropzone>
                <FileUploadList>
                  {field.value?.map((file, index) => (
                    <FileUploadItem key={index} value={file}>
                      <FileUploadItemPreview />
                      <FileUploadItemMetadata />
                      <FileUploadItemDelete asChild>
                        <Button
                          type='button'
                          variant={'ghost'}
                          size='icon'
                          className='size-7'
                        >
                          <XIcon />
                          <span className='sr-only'>Delete</span>
                        </Button>
                      </FileUploadItemDelete>
                    </FileUploadItem>
                  ))}
                </FileUploadList>
              </FileUpload>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type='submit'
          className='w-full'
          disabled={form.formState.isSubmitting}
        >
          <LoadingSwap isLoading={form.formState.isSubmitting}>
            {product ? 'Update' : 'Create'}
          </LoadingSwap>
        </Button>
      </form>
    </Form>
  );
}