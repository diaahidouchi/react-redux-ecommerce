import { initDatabase } from './src/db/database.js';

const db = initDatabase();
db.exec('DELETE FROM cart_items');
db.exec('DELETE FROM order_items');
db.exec('DELETE FROM orders');
db.exec('DELETE FROM products');

const insert = db.prepare(`
  INSERT INTO products (name, category, price, image, stock)
  VALUES (?, ?, ?, ?, ?)
`);

const mockProducts = [
  {
    name: 'Sony WH-1000XM5 Wireless Headphones',
    category: 'Audio',
    price: 48000,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
    stock: 15
  },
  {
    name: 'Apple AirPods Max - Space Gray',
    category: 'Audio',
    price: 89000,
    image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&q=80',
    stock: 8
  },
  {
    name: 'Keychron Q1 Pro Custom Mechanical Keyboard',
    category: 'Computing',
    price: 26500,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=80',
    stock: 20
  },
  {
    name: 'Logitech MX Master 3S Wireless Mouse',
    category: 'Accessories',
    price: 14800,
    image: 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?w=800&q=80',
    stock: 35
  },
  {
    name: 'Dell UltraSharp 27" 4K USB-C Hub Monitor',
    category: 'Computing',
    price: 72000,
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800&q=80',
    stock: 10
  },
  {
    name: 'Apple Watch Ultra 2 GPS + Cellular',
    category: 'Wearables',
    price: 115000,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
    stock: 6
  },
  {
    name: 'Anker 737 GaNPrime 140W Power Bank',
    category: 'Accessories',
    price: 18500,
    image: 'https://images.unsplash.com/photo-1609592424364-772e00810d7a?w=800&q=80',
    stock: 28
  },
  {
    name: 'DualSense Wireless Controller - Midnight Black',
    category: 'Gaming',
    price: 9800,
    image: 'https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?w=800&q=80',
    stock: 40
  },
  {
    name: 'Minimalist Full-Grain Leather Desk Mat',
    category: 'Workspace',
    price: 6200,
    image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=800&q=80',
    stock: 50
  },
  {
    name: 'Bose SoundLink Flex Bluetooth Speaker',
    category: 'Audio',
    price: 19900,
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&q=80',
    stock: 22
  },
  {
    name: 'Elgato Stream Deck MK.2 Studio Controller',
    category: 'Gaming',
    price: 21500,
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&q=80',
    stock: 14
  },
  {
    name: 'Nomad Base One Max MagSafe Charger',
    category: 'Accessories',
    price: 16000,
    image: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800&q=80',
    stock: 18
  }
];

for (const p of mockProducts) {
  insert.run(p.name, p.category, p.price, p.image, p.stock);
}

const count = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
console.log('Seeded database with products count:', count);
