import { createBrowserRouter, Navigate } from 'react-router-dom'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { LoginPage } from '@/features/auth/LoginPage'
import { BuilderLayout } from '@/layouts/BuilderLayout'
import { AdminLayout } from '@/layouts/AdminLayout'
import { OrdersPage } from '@/features/builder/OrdersPage'
import { OrderEditorPage } from '@/features/builder/OrderEditorPage'
import { AdminHomePage } from '@/features/admin/AdminHomePage'
import { ConstantPagesPage } from '@/features/admin/constantPages/ConstantPagesPage'
import { ProductsPage } from '@/features/admin/inventory/ProductsPage'
import { MaterialGroupsPage } from '@/features/admin/inventory/MaterialGroupsPage'
import { SuppliersPage } from '@/features/admin/inventory/SuppliersPage'
import { MaterialsPage } from '@/features/builder/MaterialsPage'
import { ReportsPage } from '@/features/builder/ReportsPage'
import { AccountsPage } from '@/features/admin/users/AccountsPage'
import { CategoriesPage } from '@/features/admin/lookups/CategoriesPage'
import { FunctionTypesPage } from '@/features/admin/lookups/FunctionTypesPage'
import { ItemsPage } from '@/features/admin/items/ItemsPage'
import { RecipeEditorPage } from '@/features/admin/items/RecipeEditorPage'
import { TemplatesPage } from '@/features/admin/templates/TemplatesPage'
import { TemplateEditorPage } from '@/features/admin/templates/TemplateEditorPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      { path: '/', element: <Navigate to="/app/orders" replace /> },

      // Menu Builder area
      {
        path: '/app',
        element: <BuilderLayout />,
        children: [
          { index: true, element: <Navigate to="orders" replace /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'orders/new', element: <OrderEditorPage /> },
          { path: 'orders/:orderId', element: <OrderEditorPage /> },
          { path: 'orders/:orderId/materials', element: <MaterialsPage /> },
          { path: 'reports', element: <ReportsPage /> },
        ],
      },

      // Admin / Setup area
      {
        path: '/admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminHomePage /> },
          { path: 'categories', element: <CategoriesPage /> },
          { path: 'items', element: <ItemsPage /> },
          { path: 'items/:itemId/recipe', element: <RecipeEditorPage /> },
          { path: 'function-types', element: <FunctionTypesPage /> },
          { path: 'templates', element: <TemplatesPage /> },
          { path: 'templates/new', element: <TemplateEditorPage /> },
          { path: 'templates/:templateId', element: <TemplateEditorPage /> },
          { path: 'products', element: <ProductsPage /> },
          { path: 'material-groups', element: <MaterialGroupsPage /> },
          { path: 'suppliers', element: <SuppliersPage /> },
          { path: 'constant-pages', element: <ConstantPagesPage /> },
          { path: 'accounts', element: <AccountsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
