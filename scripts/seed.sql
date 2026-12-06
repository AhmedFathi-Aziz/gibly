INSERT OR IGNORE INTO roles (id, name, description, created_at, updated_at)
VALUES
  ('customer', 'Customer', 'Standard Gibly customer account', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('customer_support', 'Customer Support', 'Supports customer requests and inquiries', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('purchasing', 'Purchasing Employee', 'Manages approved purchasing activities', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('operations', 'Operations Manager', 'Manages orders and shipment operations', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('finance', 'Finance Employee', 'Manages payments and financial records', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('administrator', 'Administrator', 'Administrative platform access', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('super_admin', 'Super Admin', 'Full platform access', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

INSERT OR IGNORE INTO permissions (id, name, description, created_at, updated_at)
VALUES
  ('requests.read', 'requests.read', 'Read product requests', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('requests.manage', 'requests.manage', 'Manage product requests', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('quotations.manage', 'quotations.manage', 'Create and revise quotations', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('orders.manage', 'orders.manage', 'Manage orders and purchases', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('shipments.manage', 'shipments.manage', 'Manage shipments and tracking', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('payments.manage', 'payments.manage', 'Manage payment records', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('customers.manage', 'customers.manage', 'Manage customer accounts', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('employees.manage', 'employees.manage', 'Manage employee accounts and roles', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('reporting.read', 'reporting.read', 'Read administrative reports', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
VALUES
  ('customer_support', 'requests.read'),
  ('customer_support', 'requests.manage'),
  ('purchasing', 'requests.read'),
  ('purchasing', 'quotations.manage'),
  ('purchasing', 'orders.manage'),
  ('operations', 'requests.read'),
  ('operations', 'orders.manage'),
  ('operations', 'shipments.manage'),
  ('finance', 'payments.manage'),
  ('finance', 'reporting.read'),
  ('administrator', 'requests.read'),
  ('administrator', 'requests.manage'),
  ('administrator', 'quotations.manage'),
  ('administrator', 'orders.manage'),
  ('administrator', 'shipments.manage'),
  ('administrator', 'payments.manage'),
  ('administrator', 'customers.manage'),
  ('administrator', 'reporting.read'),
  ('super_admin', 'requests.read'),
  ('super_admin', 'requests.manage'),
  ('super_admin', 'quotations.manage'),
  ('super_admin', 'orders.manage'),
  ('super_admin', 'shipments.manage'),
  ('super_admin', 'payments.manage'),
  ('super_admin', 'customers.manage'),
  ('super_admin', 'employees.manage'),
  ('super_admin', 'reporting.read');

INSERT OR IGNORE INTO countries (code, name_en, name_ar, is_active, created_at, updated_at)
VALUES
  ('EG', 'Egypt', 'مصر', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('AE', 'United Arab Emirates', 'الإمارات العربية المتحدة', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

INSERT OR IGNORE INTO currencies (code, name_en, name_ar, symbol, is_active, created_at, updated_at)
VALUES
  ('EGP', 'Egyptian Pound', 'الجنيه المصري', 'E£', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('AED', 'United Arab Emirates Dirham', 'الدرهم الإماراتي', 'د.إ', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

INSERT OR IGNORE INTO system_settings (key, value, created_at, updated_at)
VALUES
  ('default_locale', 'en', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('supported_locales', '["en","ar"]', strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

INSERT OR IGNORE INTO product_categories (id, slug, name_en, name_ar, is_active, created_at, updated_at)
VALUES
  ('electronics', 'electronics', 'Electronics', 'إلكترونيات', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('fashion', 'fashion', 'Fashion', 'أزياء', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('beauty', 'beauty', 'Beauty', 'جمال', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('home-living', 'home-living', 'Home & Living', 'المنزل والمعيشة', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('health', 'health', 'Health', 'الصحة', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('specialty', 'specialty', 'Specialty Items', 'منتجات متخصصة', 1, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);
