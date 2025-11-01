import React, { useCallback, useEffect, useState } from 'react';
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
import { PlusIcon } from 'lucide-react';
import z from 'zod';
import { useFieldArray, useForm } from 'react-hook-form';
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
import { Trash2Icon } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';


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
    <div className='flex items-center gap-2 mt-3'>
      <Button disabled={page <= 1} onClick={() => onPage(page - 1)} variant='outline'>
        Prev
      </Button>
      {pages.map(p => (
        <Button
          key={p}
          onClick={() => onPage(p)}
          variant='ghost'
          className={cn(p === page && 'bg-blue-600 text-white')}
        >
          {p}
        </Button>
      ))}
      <Button disabled={page >= totalPages} onClick={() => onPage(page + 1)} variant='outline'>
        Next
      </Button>
    </div>
  );
}

export default function OrdersPage() {
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [query, setQuery] = useState('');
  const [pageInfo, setPageInfo] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    limit: 10,
  });

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const fetchOrders = useCallback(
    (page = 1, limit = pageInfo.limit, q = query) => {
      const numericLimit = Number(limit) || 10;
      return api
        .get('/orders', { params: { q, page, limit: numericLimit } })
        .then(r => {
          const { items, pageInfo: pi } = normalizeListResponse(r);
          setOrders(items);
          if (pi) {
            setPageInfo(prev => ({
              ...prev,
              page: pi.page,
              totalPages: pi.totalPages,
              total: pi.total,
              limit: pi.limit ?? numericLimit,
            }));
          } else {
            setPageInfo(prev => ({
              ...prev,
              page: 1,
              totalPages: 1,
              total: items.length,
              limit: numericLimit,
            }));
          }
        })
        .catch(console.error);
    },
    [setOrders, setPageInfo]
  );

  useEffect(() => {
    api
      .get('/users')
      .then(r => setUsers(normalizeListResponse(r).items))
      .catch(console.error);

    api
      .get('/products')
      .then(r => setProducts(normalizeListResponse(r).items))
      .catch(console.error);

    fetchOrders(1, pageInfo.limit, query);
  }, []);

  const handleSearch = () => {
    fetchOrders(1, pageInfo.limit, query);
  };

  return (
    <div>
      <h1 className='text-2xl font-bold mb-4'>Orders</h1>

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
                    placeholder='Search orders (user/product/id)...'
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
                  value={String(pageInfo.limit)}
                  onValueChange={value => {
                    const nextLimit = Number(value) || 10;
                    setPageInfo(prev => ({ ...prev, limit: nextLimit }));
                    fetchOrders(1, nextLimit, query);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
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
                      <PlusIcon /> Create order
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle className='text-xl font-bold'>Create order</DialogTitle>
                    </DialogHeader>
                    <OrderForm
                      users={users}
                      products={products}
                      refetch={() => fetchOrders(1, pageInfo.limit, query)}
                      onClose={() => setIsCreateOpen(false)}
                    />
                  </DialogContent>
                </Dialog>
              </ButtonGroup>
            </ButtonGroup>
          </div>
        </CardHeader>

        <CardContent>
          <h2 className='font-semibold mb-2'>Recent Orders</h2>
          {orders.length === 0 && <div>No orders yet</div>}
          {orders.map(o => (
            <div key={o._id} className='border-b py-3'>
              <div className='flex justify-between items-start gap-4'>
                <div className='flex gap-4 items-center'>
                  <div className='w-12'>
                    <img
                      src={o.items?.[0]?.productId?.imageUrl || '/placeholder.png'}
                      alt=''
                      className='w-12 h-12 object-cover rounded'
                    />
                  </div>
                  <div>
                    <div className='font-semibold'>{o.userId?.name}</div>
                    <div className='text-sm text-gray-500'>{new Date(o.orderDate).toLocaleString()}</div>
                    <div className='text-sm text-gray-600 mt-1'>
                      {o.items.length} item{o.items.length > 1 ? 's' : ''} • ₹{o.totalAmount}
                    </div>
                  </div>
                </div>

                <div className='text-right'>
                  <div className='text-sm text-gray-500'>Order ID</div>
                  <div className='font-mono text-sm'>{String(o._id).slice(-6)}</div>
                </div>
              </div>

              <div className='mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm'>
                {o.items.map((it, idx) => {
                  const product = it.productId;
                  return (
                    <div key={idx} className='flex items-center gap-3 border rounded p-2'>
                      <div className='w-16 h-16 shrink-0'>
                        {product?.imageUrl ? (
                          <img src={product.imageUrl} alt={product.name} className='w-16 h-16 object-cover rounded' />
                        ) : (
                          <div className='w-16 h-16 bg-gray-100 flex items-center justify-center text-gray-400 rounded'>No Image</div>
                        )}
                      </div>
                      <div className='flex-1'>
                        <div className='font-medium'>{product?.name}</div>
                        <div className='text-gray-500'>
                          Qty: {it.quantity} × ₹{it.price} = ₹{it.price * it.quantity}
                        </div>
                        <div className='text-gray-400 text-xs mt-1'>{product?.categoryId?.name || ''}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </CardContent>

        <CardFooter>
          <Pagination page={pageInfo.page} totalPages={pageInfo.totalPages} onPage={p => fetchOrders(p, pageInfo.limit, query)} />
        </CardFooter>
      </Card>
    </div>
  );
}

const schema = z.object({
  userId: z.string().nonempty(),
  items: z
    .array(
      z.object({
        productId: z.string().nonempty(),
        quantity: z.number().min(1),
      })
    )
    .nonempty(),
});

function OrderForm({ users, products, refetch, onClose }) {
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      userId: '',
      items: [{ productId: '', quantity: 1 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  });

  async function submit(data) {
    try {
      await api.post(`/orders`, data);
      form.reset();
      if (typeof refetch === 'function') {
        await refetch();
      }
      if (typeof onClose === 'function') {
        onClose();
      }
    } catch (error) {
      alert(error.response?.data?.error || error.message || 'Failed to create');
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)}>
        <FormField
          control={form.control}
          name='userId'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Select user</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className='w-full'>
                    <SelectValue placeholder='Choose a user' />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {users.map(u => (
                    <SelectItem key={u._id} value={u._id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
                <FormMessage />
              </Select>
            </FormItem>
          )}
        />

        <div>
          <div className='flex items-center justify-between mb-2'>
            <h3 className='font-semibold'>Items</h3>
            <Button type='button' variant='link' onClick={() => append({ productId: '', quantity: 1 })}>
              Add item
            </Button>
          </div>

          {fields.map((field, index) => (
            <div key={field.id} className='flex gap-2 mb-2'>
              <FormField
                control={form.control}
                name={`items.${index}.productId`}
                render={({ field }) => (
                  <FormItem className='flex-1'>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className='w-full'>
                          <SelectValue placeholder='Select product' />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products.map(p => (
                          <SelectItem key={p._id} value={p._id}>
                            {p.name} - ₹{p.price}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name={`items.${index}.quantity`}
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input type='number' {...field} min={1} value={field.value || 1} className='w-24' onChange={e => field.onChange(Number(e.target.value))} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type='button' variant='destructive' size='icon' onClick={() => remove(index)}>
                <Trash2Icon />
              </Button>
            </div>
          ))}
        </div>

        <Button type='submit' className='w-full'>
          Create Order
        </Button>
      </form>
    </Form>
  );
}