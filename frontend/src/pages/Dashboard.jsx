import React, { useEffect, useState } from 'react';
import api from '../services/api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';


ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

function formatDateKey(date) {
  const d = new Date(date);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function lastNDaysKeys(n) {
  const keys = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    keys.push(formatDateKey(d));
  }
  return keys;
}

export default function Dashboard() {
  const [summary, setSummary] = useState({
    totalUsers: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
  });
  const [ordersRaw, setOrdersRaw] = useState([]); 
  const DAYS = 14;

  useEffect(() => {
    api
      .get('/dashboard')
      .then(res => setSummary(res.data))
      .catch(console.error);
    api
      .get('/orders')
      .then(res => {
        const ordersArray = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.data)
          ? res.data.data
          : [];
        setOrdersRaw(ordersArray);
      })
      .catch(console.error);
  }, []);

  const dayKeys = lastNDaysKeys(DAYS);
  const ordersByDay = dayKeys.reduce((acc, k) => ({ ...acc, [k]: 0 }), {});
  const revenueByDay = dayKeys.reduce((acc, k) => ({ ...acc, [k]: 0 }), {});

  const orders = Array.isArray(ordersRaw) ? ordersRaw : [];

  orders.forEach(o => {
    const key = formatDateKey(o.orderDate || o.createdAt || new Date());
    if (key in ordersByDay) {
      ordersByDay[key] += 1;
      revenueByDay[key] += Number(o.totalAmount || 0);
    }
  });

  const ordersDataset = {
    labels: dayKeys,
    datasets: [
      {
        label: 'Orders',
        data: dayKeys.map(k => ordersByDay[k]),
        borderColor: 'rgba(59,130,246,1)',
        backgroundColor: 'rgba(59,130,246,0.2)',
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const revenueDataset = {
    labels: dayKeys,
    datasets: [
      {
        label: 'Revenue',
        data: dayKeys.map(k => revenueByDay[k]),
        backgroundColor: 'rgba(34,197,94,0.6)',
        borderColor: 'rgba(34,197,94,1)',
      },
    ],
  };

  return (
    <div>
      <h1 className='text-2xl font-bold mb-4'>Dashboard</h1>

      <div className='grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6'>
        <div className='bg-white p-4 shadow rounded'>
          <div className='text-sm text-gray-500'>Users</div>
          <div className='text-2xl font-semibold'>{summary.totalUsers}</div>
        </div>
        <div className='bg-white p-4 shadow rounded'>
          <div className='text-sm text-gray-500'>Products</div>
          <div className='text-2xl font-semibold'>{summary.totalProducts}</div>
        </div>
        <div className='bg-white p-4 shadow rounded'>
          <div className='text-sm text-gray-500'>Orders</div>
          <div className='text-2xl font-semibold'>{summary.totalOrders}</div>
        </div>
        <div className='bg-white p-4 shadow rounded'>
          <div className='text-sm text-gray-500'>Revenue</div>
          <div className='text-2xl font-semibold'>
            {format(summary.totalRevenue)}
          </div>
        </div>
      </div>

      <div className='grid grid-cols-1 xl:grid-cols-2 gap-6'>
        <div className='bg-white p-4 shadow rounded'>
          <div className='flex items-center justify-between mb-2'>
            <div className='font-semibold'>Orders (last {DAYS} days)</div>
            <div className='text-sm text-gray-500'>
              Total: {dayKeys.reduce((s, k) => s + ordersByDay[k], 0)}
            </div>
          </div>
          <Line
            data={ordersDataset}
            options={{
              responsive: true,
              plugins: { legend: { display: false } },
              scales: {
                x: {
                  type: 'category',
                  ticks: { maxRotation: 0, minRotation: 0 },
                },
                y: { beginAtZero: true, precision: 0 },
              },
            }}
            height={150}
          />
        </div>

        <div className='bg-white p-4 shadow rounded'>
          <div className='flex items-center justify-between mb-2'>
            <div className='font-semibold'>Revenue (last {DAYS} days)</div>
            <div className='text-sm text-gray-500'>
              Total: {format(dayKeys.reduce((s, k) => s + revenueByDay[k], 0))}
            </div>
          </div>
          <Bar
            data={revenueDataset}
            options={{
              responsive: true,
              plugins: { legend: { display: false } },
              scales: {
                x: {
                  type: 'category',
                  ticks: { maxRotation: 0, minRotation: 0 },
                },
                y: { beginAtZero: true },
              },
            }}
            height={150}
          />
        </div>
      </div>
    </div>
  );
}

function format(price) {
  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  });
  return formatter.format(price);
}
