require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;

// Use your provided JWT secret
const JWT_SECRET = process.env.JWT_SECRET || 'e41170a550b4a5c654cfce043182e5ec';

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Mock database (in production, use real database)
let users = [
  {
    id: 1,
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@sambic.com',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
    countryCode: '+977',
    phone: '9821323334',
    isAdmin: true,
    isStaff: false,
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    firstName: 'Staff',
    lastName: 'User',
    email: 'staff@sambic.com',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
    countryCode: '+977',
    phone: '9821323335',
    isAdmin: false,
    isStaff: true,
    createdAt: new Date().toISOString()
  }
];

let products = [
  {
    id: 1,
    name: "Paper Cups",
    category: "paper-cups",
    code: "SB-PC001",
    price: 12.99,
    priceNPR: 1699,
    description: "High-quality paper cups available in various sizes and designs. Perfect for hot and cold beverages with custom printing options for branding.",
    status: "active",
    image: "/images/paper-cups.jpg",
    sizes: ["Small (8oz)", "Medium (12oz)", "Large (16oz)"],
    colors: ["White", "Kraft", "Custom Print"],
    minQuantity: 1000,
    inStock: true
  },
  {
    id: 2,
    name: "Paper Straws",
    category: "straws",
    code: "SB-PS002",
    price: 8.99,
    priceNPR: 1179,
    description: "Eco-friendly paper straws that maintain their structure in beverages. Available in various colors and custom printing options. Biodegradable and compostable.",
    status: "active",
    image: "/images/paper-straws.jpg",
    sizes: ["Small (6in)", "Medium (8in)", "Large (10in)"],
    colors: ["White", "Green", "Blue", "Custom Print"],
    minQuantity: 5000,
    inStock: true
  },
  {
    id: 3,
    name: "Tissue Paper",
    category: "tissue-paper",
    code: "SB-TP003",
    price: 6.99,
    priceNPR: 915,
    description: "Soft and absorbent tissue paper available in various colors and packaging options. Perfect for personal care, restaurants, and hospitality industries.",
    status: "active",
    image: "/images/tissue-paper.jpg",
    sizes: ["Small (20x20cm)", "Medium (25x25cm)", "Large (30x30cm)"],
    colors: ["White", "Pink", "Blue", "Custom Print"],
    minQuantity: 2000,
    inStock: true
  },
  {
    id: 4,
    name: "Plastic Plates",
    category: "plastic-plates",
    code: "SB-PP004",
    price: 15.99,
    priceNPR: 2095,
    description: "Durable and elegant plastic plates perfect for parties, events, and catering services. Available in various sizes, colors, and designs.",
    status: "active",
    image: "/images/plastic-plates.jpg",
    sizes: ["Small (6\")", "Medium (9\")", "Large (12\")"],
    colors: ["White", "Clear", "Black", "Custom Color"],
    minQuantity: 1000,
    inStock: true
  }
];

let inquiries = [];
let orders = [];
let attendance = [];

// Authentication Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      error: 'Access token required'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        error: 'Invalid or expired token'
      });
    }
    req.user = user;
    next();
  });
}

function requireAdmin(req, res, next) {
  if (!req.user.isAdmin) {
    return res.status(403).json({
      error: 'Admin access required'
    });
  }
  next();
}

function requireStaff(req, res, next) {
  if (!req.user.isStaff && !req.user.isAdmin) {
    return res.status(403).json({
      error: 'Staff or Admin access required'
    });
  }
  next();
}

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, email, countryCode, phone, password, confirmPassword } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        error: 'Please fill in all required fields'
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        error: 'Passwords do not match'
      });
    }

    // Check if user already exists
    const existingUser = users.find(user => user.email === email);
    if (existingUser) {
      return res.status(400).json({
        error: 'User with this email already exists'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = {
      id: users.length + 1,
      firstName,
      lastName,
      email,
      countryCode: countryCode || '+977',
      phone: phone || '',
      password: hashedPassword,
      isAdmin: false,
      isStaff: false,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);

    // Generate token using your JWT secret
    const token = jwt.sign(
      { 
        userId: newUser.id, 
        email: newUser.email, 
        isAdmin: newUser.isAdmin, 
        isStaff: newUser.isStaff 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Remove password from response
    const { password: _, ...userWithoutPassword } = newUser;

    res.status(201).json({
      message: 'User registered successfully',
      user: userWithoutPassword,
      token
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      error: 'Internal server error during registration'
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: 'Email and password are required'
      });
    }

    // Find user
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Invalid email or password'
      });
    }

    // Role-based access check
    if (role === 'admin' && !user.isAdmin) {
      return res.status(403).json({
        error: 'Admin access denied'
      });
    }

    if (role === 'staff' && !user.isStaff) {
      return res.status(403).json({
        error: 'Staff access denied'
      });
    }

    // Generate token using your JWT secret
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        isAdmin: user.isAdmin, 
        isStaff: user.isStaff 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      message: 'Login successful',
      user: userWithoutPassword,
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Internal server error during login'
    });
  }
});

// User Routes
app.get('/api/users/profile', authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.user.userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const { password, ...userWithoutPassword } = user;
  res.json(userWithoutPassword);
});

app.put('/api/users/profile', authenticateToken, async (req, res) => {
  try {
    const { firstName, lastName, phone, countryCode } = req.body;
    const userIndex = users.findIndex(u => u.id === req.user.userId);

    if (userIndex === -1) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update user
    users[userIndex] = {
      ...users[userIndex],
      firstName: firstName || users[userIndex].firstName,
      lastName: lastName || users[userIndex].lastName,
      phone: phone || users[userIndex].phone,
      countryCode: countryCode || users[userIndex].countryCode,
      updatedAt: new Date().toISOString()
    };

    const { password, ...updatedUser } = users[userIndex];
    res.json({
      message: 'Profile updated successfully',
      user: updatedUser
    });

  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Product Routes
app.get('/api/products', (req, res) => {
  const { category, search } = req.query;
  
  let filteredProducts = products;

  if (category) {
    filteredProducts = filteredProducts.filter(product => 
      product.category === category
    );
  }

  if (search) {
    const searchLower = search.toLowerCase();
    filteredProducts = filteredProducts.filter(product =>
      product.name.toLowerCase().includes(searchLower) ||
      product.description.toLowerCase().includes(searchLower)
    );
  }

  res.json({
    products: filteredProducts,
    total: filteredProducts.length
  });
});

app.get('/api/products/:id', (req, res) => {
  const product = products.find(p => p.id === parseInt(req.params.id));
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(product);
});

app.post('/api/products', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { name, category, code, price, priceNPR, description, image, sizes, colors, minQuantity } = req.body;

    const newProduct = {
      id: products.length + 1,
      name,
      category,
      code,
      price,
      priceNPR,
      description,
      image,
      sizes: sizes || [],
      colors: colors || [],
      minQuantity: minQuantity || 1000,
      inStock: true,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    products.push(newProduct);
    res.status(201).json({
      message: 'Product created successfully',
      product: newProduct
    });

  } catch (error) {
    console.error('Product creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/products/:id', authenticateToken, requireAdmin, (req, res) => {
  try {
    const productIndex = products.findIndex(p => p.id === parseInt(req.params.id));
    if (productIndex === -1) {
      return res.status(404).json({ error: 'Product not found' });
    }

    products[productIndex] = {
      ...products[productIndex],
      ...req.body,
      updatedAt: new Date().toISOString()
    };

    res.json({
      message: 'Product updated successfully',
      product: products[productIndex]
    });

  } catch (error) {
    console.error('Product update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Inquiry Routes
app.post('/api/inquiries', (req, res) => {
  try {
    const { firstName, lastName, email, phone, company, message } = req.body;

    const newInquiry = {
      id: inquiries.length + 1,
      firstName,
      lastName,
      email,
      phone,
      company,
      message,
      status: 'new',
      createdAt: new Date().toISOString()
    };

    inquiries.push(newInquiry);
    res.status(201).json({
      message: 'Inquiry submitted successfully',
      inquiry: newInquiry
    });

  } catch (error) {
    console.error('Inquiry submission error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/inquiries', authenticateToken, requireStaff, (req, res) => {
  const { status } = req.query;
  
  let filteredInquiries = inquiries;

  if (status) {
    filteredInquiries = filteredInquiries.filter(inquiry => inquiry.status === status);
  }

  res.json({
    inquiries: filteredInquiries,
    total: filteredInquiries.length
  });
});

app.put('/api/inquiries/:id/status', authenticateToken, requireStaff, (req, res) => {
  try {
    const { status } = req.body;
    const inquiryIndex = inquiries.findIndex(i => i.id === parseInt(req.params.id));

    if (inquiryIndex === -1) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }

    inquiries[inquiryIndex].status = status;
    inquiries[inquiryIndex].updatedAt = new Date().toISOString();

    res.json({
      message: 'Inquiry status updated successfully',
      inquiry: inquiries[inquiryIndex]
    });

  } catch (error) {
    console.error('Inquiry status update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Order Routes
app.post('/api/orders', authenticateToken, (req, res) => {
  try {
    const { items, total, totalNPR, shippingAddress, paymentMethod } = req.body;

    const newOrder = {
      id: orders.length + 1,
      userId: req.user.userId,
      items,
      total,
      totalNPR,
      shippingAddress,
      paymentMethod,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    orders.push(newOrder);
    res.status(201).json({
      message: 'Order placed successfully',
      order: newOrder
    });

  } catch (error) {
    console.error('Order placement error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/orders', authenticateToken, (req, res) => {
  const userOrders = orders.filter(order => order.userId === req.user.userId);
  res.json({
    orders: userOrders,
    total: userOrders.length
  });
});

app.get('/api/orders/all', authenticateToken, requireStaff, (req, res) => {
  const { status } = req.query;
  
  let filteredOrders = orders;

  if (status) {
    filteredOrders = filteredOrders.filter(order => order.status === status);
  }

  res.json({
    orders: filteredOrders,
    total: filteredOrders.length
  });
});

app.put('/api/orders/:id/status', authenticateToken, requireStaff, (req, res) => {
  try {
    const { status } = req.body;
    const orderIndex = orders.findIndex(o => o.id === parseInt(req.params.id));

    if (orderIndex === -1) {
      return res.status(404).json({ error: 'Order not found' });
    }

    orders[orderIndex].status = status;
    orders[orderIndex].updatedAt = new Date().toISOString();

    res.json({
      message: 'Order status updated successfully',
      order: orders[orderIndex]
    });

  } catch (error) {
    console.error('Order status update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Attendance Routes
app.post('/api/attendance/check-in', authenticateToken, requireStaff, (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const existingAttendance = attendance.find(a => 
      a.userId === req.user.userId && a.date === today
    );

    if (existingAttendance) {
      return res.status(400).json({ error: 'Already checked in today' });
    }

    const newAttendance = {
      id: attendance.length + 1,
      userId: req.user.userId,
      date: today,
      checkIn: new Date().toISOString(),
      status: 'present'
    };

    attendance.push(newAttendance);
    res.status(201).json({
      message: 'Checked in successfully',
      attendance: newAttendance
    });

  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/attendance/check-out', authenticateToken, requireStaff, (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const attendanceRecord = attendance.find(a => 
      a.userId === req.user.userId && a.date === today
    );

    if (!attendanceRecord) {
      return res.status(400).json({ error: 'No check-in record found for today' });
    }

    if (attendanceRecord.checkOut) {
      return res.status(400).json({ error: 'Already checked out today' });
    }

    attendanceRecord.checkOut = new Date().toISOString();
    res.json({
      message: 'Checked out successfully',
      attendance: attendanceRecord
    });

  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/attendance', authenticateToken, requireStaff, (req, res) => {
  const userAttendance = attendance.filter(a => a.userId === req.user.userId);
  res.json({
    attendance: userAttendance,
    total: userAttendance.length
  });
});

app.get('/api/attendance/all', authenticateToken, requireAdmin, (req, res) => {
  const { date } = req.query;
  
  let filteredAttendance = attendance;

  if (date) {
    filteredAttendance = filteredAttendance.filter(a => a.date === date);
  }

  // Populate user details
  const attendanceWithUsers = filteredAttendance.map(record => {
    const user = users.find(u => u.id === record.userId);
    return {
      ...record,
      user: user ? { firstName: user.firstName, lastName: user.lastName, email: user.email } : null
    };
  });

  res.json({
    attendance: attendanceWithUsers,
    total: attendanceWithUsers.length
  });
});

// Dashboard Routes
app.get('/api/dashboard/stats', authenticateToken, requireAdmin, (req, res) => {
  const totalUsers = users.length;
  const totalProducts = products.length;
  const totalOrders = orders.length;
  const totalInquiries = inquiries.length;
  
  const pendingOrders = orders.filter(order => order.status === 'pending').length;
  const newInquiries = inquiries.filter(inquiry => inquiry.status === 'new').length;
  
  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = attendance.filter(a => a.date === today).length;

  const revenue = orders.reduce((total, order) => total + parseFloat(order.total), 0);

  res.json({
    stats: {
      totalUsers,
      totalProducts,
      totalOrders,
      totalInquiries,
      pendingOrders,
      newInquiries,
      todayAttendance,
      revenue: revenue.toFixed(2)
    }
  });
});

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Sambic Backend API',
    version: '1.0.0',
    jwt_secret: 'Configured with provided secret key',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      products: '/api/products',
      inquiries: '/api/inquiries',
      orders: '/api/orders',
      attendance: '/api/attendance',
      dashboard: '/api/dashboard'
    }
  });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    jwt: 'Configured',
    database: {
      users: users.length,
      products: products.length,
      inquiries: inquiries.length,
      orders: orders.length,
      attendance: attendance.length
    }
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `The route ${req.originalUrl} does not exist`
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global Error Handler:', error);
  
  res.status(error.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Something went wrong!' : error.message,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
🚀 Server is running!
📍 Port: ${PORT}
🌍 Environment: ${process.env.NODE_ENV || 'development'}
🔐 JWT Secret: Configured with provided key
📅 Started at: ${new Date().toISOString()}
🔗 Local: http://localhost:${PORT}

Default Admin Credentials:
📧 Email: admin@sambic.com
🔑 Password: password

Default Staff Credentials:
📧 Email: staff@sambic.com  
🔑 Password: password

Available Endpoints:
🔐 Auth: POST /api/auth/register, POST /api/auth/login
👥 Users: GET/PUT /api/users/profile
📦 Products: GET /api/products, GET /api/products/:id
📞 Inquiries: POST /api/inquiries, GET/PUT /api/inquiries
🛒 Orders: POST /api/orders, GET /api/orders
⏰ Attendance: POST /api/attendance/check-in, POST /api/attendance/check-out
📊 Dashboard: GET /api/dashboard/stats
  `);
});

module.exports = app;