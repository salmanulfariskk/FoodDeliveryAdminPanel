import { Routes, Route, Link, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import UsersPage from './pages/UsersPage';
import CategoriesPage from './pages/CategoriesPage';
import ProductsPage from './pages/ProductsPage';
import OrdersPage from './pages/OrdersPage';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from './components/ui/sidebar';
import { LayoutDashboardIcon } from 'lucide-react';
import { UsersIcon } from 'lucide-react';
import { ListTreeIcon } from 'lucide-react';
import { BoxesIcon } from 'lucide-react';
import { ShoppingCartIcon } from 'lucide-react';

const items = [
  {
    title: 'Dashboard',
    url: '/',
    Icon: LayoutDashboardIcon,
  },
  {
    title: 'Users',
    url: '/users',
    Icon: UsersIcon,
  },
  {
    title: 'Categories',
    url: '/categories',
    Icon: ListTreeIcon,
  },
  {
    title: 'Products',
    url: '/products',
    Icon: BoxesIcon,
  },
  {
    title: 'Orders',
    url: '/orders',
    Icon: ShoppingCartIcon,
  },
];

export default function App() {
  const location = useLocation();
  const {isMobile} = useSidebar()
  return (
    <>
      <Sidebar variant=''>
        <SidebarHeader>
          <Link to={'/'}>
            <h2 className='font-bold text-lg mb-4'>Admin Panel</h2>
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  {items.map((item, i) => (
                    <SidebarMenuButton
                      isActive={location.pathname === item.url}
                      asChild
                      key={i}
                    >
                      <Link to={item.url}>
                        <item.Icon /> {item.title}
                      </Link>
                    </SidebarMenuButton>
                  ))}
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      {isMobile && (
        <SidebarTrigger />
      )}
      <main className='flex-1 p-6'>
        <div className='container mx-auto max-w-7xl'>
          <Routes>
            <Route path='/' element={<Dashboard />} />
            <Route path='/users' element={<UsersPage />} />
            <Route path='/categories' element={<CategoriesPage />} />
            <Route path='/products' element={<ProductsPage />} />
            <Route path='/orders' element={<OrdersPage />} />
          </Routes>
        </div>
      </main>
    </>
  );
}
