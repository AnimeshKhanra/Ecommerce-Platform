// export interface DashboardStats {
//   totalUsers: number;
//   totalProducts: number;
//   totalOrders: number;
//   totalSales: number;
//   revenueByMonth: {
//     createdAt: string;
//     _sum: {
//       totalAmount: number;
//     };
//   }[];
//   lowStockProducts: {
//     id: string;
//     name: string;
//     stock: number;
//   }[];
//   recentOrders: any[];
// }






export interface RevenueByMonth {
  createdAt: string;
  _sum: {
    totalAmount: number;
  };
}

export interface LowStockProduct {
  id: string;
  name: string;
  stock: number;
}

export interface RecentOrder {
  id: string;
  user?: {
    name: string;
  } | null;
  totalAmount: number | string;
  status: string;
}

export interface DashboardStats {
  totalUsers: number;
  totalProducts: number;
  totalOrders: number;
  totalSales: number;
  revenueByMonth: RevenueByMonth[];
  lowStockProducts: LowStockProduct[];
  recentOrders: RecentOrder[];
}

