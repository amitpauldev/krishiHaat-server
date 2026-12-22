# KrishiHaat Server

**KrishiHaat** is the backend API server for a farm-to-home harvest pre-order platform. It provides RESTful APIs for managing crops, harvest batches, customer orders, and online payments.

The backend is built with **Node.js, Express.js, MongoDB, and Mongoose**. It also integrates Better Auth JWT verification for authentication and role-based authorization, along with SSLCommerz for payment processing.

Live Demo: https://krishihaatbd.vercel.app/

## 🚀 Technologies Used

- **Runtime:** Node.js
- **Backend Framework:** Express.js
- **Database:** MongoDB
- **ODM:** Mongoose
- **Authentication:** Better Auth (JWT verification)
- **Authorization:** Role-based middleware
- **Payment Gateway:** SSLCommerz
- **Deployment:** Vercel
- **Module System:** ES Modules

## 📁 Project Structure

```text
server/
│
├── api/
│   └── index.js          # Vercel entry point
│
├── src/
│   ├── config/
│   │   ├── db.js         # MongoDB connection
│   │   └── env.js        # Environment configuration
│   │
│   ├── middleware/
│   │   ├── verifyToken.js
│   │   ├── verifyUser.js
│   │   ├── verifyOperator.js
│   │   └── verifyAdmin.js
│   │
│   ├── modules/
│   │   ├── crop/
│   │   ├── batch/
│   │   ├── order/
│   │   └── payment/
│   │
│   ├── app.js            # Express application configuration
│   └── server.js         # Local development entry
│
├── .env                  # Environment variables
├── .gitignore
├── package.json
└── vercel.json
```

## 📦 Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/amitpauldev/krishiHaat-server
```

### 2. Navigate to the Server Directory

```bash
cd server
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root of the server directory.

```env
# Server Configuration
NODE_ENV=development
PORT=5000

# Application URLs
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000

# Database Configuration
MONGODB_URI=your_mongodb_connection_string
DB_NAME=krishihaat

# SSLCommerz Configuration
SSLCOMMERZ_STORE_ID=your_store_id
SSLCOMMERZ_STORE_PASSWORD=your_store_password
SSLCOMMERZ_IS_SANDBOX=true
```

Add any additional environment variables required by your Better Auth JWT verification configuration.

**Important:** Never commit your `.env` file or expose database credentials, API secrets, or payment gateway credentials.

### 5. Run the Development Server

```bash
npm run dev
```

The local API server will run at:

```text
http://localhost:5000
```

To start the server without Nodemon:

```bash
npm start
```

## 🔌 API Modules

The backend follows a modular architecture. Each module separates its model, routes, controller, and service logic.

| Module  | Base Route      | Description                       |
| ------- | --------------- | --------------------------------- |
| Crop    | `/api/crops`    | Crop management                   |
| Batch   | `/api/batches`  | Harvest batch management          |
| Order   | `/api/orders`   | Customer order management         |
| Payment | `/api/payments` | Payment initiation and validation |

### Main Features

- Crop creation, retrieval, updating, and management.
- Harvest batch creation and management by verified operators.
- Public access to available harvest batches.
- Order placement and order status management.
- Buyer and operator-specific data access.
- Server-side order amount calculation.
- Stock management after successful payment validation.
- SSLCommerz payment integration.
- JWT-based authentication and role-based authorization.
- Operator dashboard statistics.

## 🔐 Authentication and Authorization

The backend uses Better Auth JWT tokens to authenticate requests.

Protected routes require an access token in the request header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Role-based middleware controls access to protected resources.

| Role     | Access                                       |
| -------- | -------------------------------------------- |
| User     | Buyer-related operations                     |
| Operator | Operator-specific batch and order operations |
| Admin    | Administrative operations                    |

Only verified operators can create harvest batches.

## 💳 Payment Integration

KrishiHaat integrates SSLCommerz for online payment processing.

The payment workflow includes:

1. A buyer initiates payment for an order.
2. The server creates a transaction and redirects the buyer to SSLCommerz.
3. SSLCommerz processes the payment.
4. The server validates the transaction with SSLCommerz.
5. The order and batch stock are updated after successful validation.
6. Payment information is recorded in the database.

Payment validation is performed on the server to prevent relying on untrusted client-side payment information.

## 🗄️ Database Collections

The application uses MongoDB with Mongoose.

The five main application collections are:

- `user` — User information managed by Better Auth.
- `crops` — Crop information.
- `batches` — Harvest batch information.
- `orders` — Buyer orders.
- `payments` — Payment transaction records.

Better Auth may also create its own authentication-related collections, such as sessions, accounts, and verification records.

## ☁️ Deployment on Vercel

The backend is configured for deployment on Vercel.

### Entry Points

- `api/index.js` — Vercel serverless entry point.
- `src/server.js` — Local development entry point.
- `src/app.js` — Express application configuration.

Vercel uses the API entry point to expose the Express application. Local development uses `server.js` to start the server with `app.listen()`.

### Deployment Steps

1. Push the server code to a GitHub repository.
2. Import the repository into Vercel.
3. Configure the project settings and deployment.
4. Add the required environment variables in Vercel Project Settings.
5. Deploy the project.

**Important:** Configure your MongoDB Atlas network access to allow connections from your deployment environment. Also ensure the production environment variables are configured correctly.

### Production API URL

```text
https://krishihaatbd.vercel.app/
```

## 🛠️ Available Scripts

| Command       | Description                                       |
| ------------- | ------------------------------------------------- |
| `npm run dev` | Starts the local development server using Nodemon |
| `npm start`   | Starts the server using Node.js                   |

## 👨‍💻 Author

**Amit Paul**

Full-Stack Web Developer

- GitHub: [@amitpauldev](https://github.com/amitpauldev)

---

_KrishiHaat — Connecting farmers directly with consumers through a smarter harvest pre-order platform._
