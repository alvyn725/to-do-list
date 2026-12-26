// URL is http://localhost:5003
import express from 'express';
import path, {  dirname } from 'path';
import { fileURLToPath } from 'url';

import authRoutes from './routes/authRoutes.js'
import authMiddleware from './middleware/authMiddleware.js'
import appRoutes from './routes/appRoutes.js'
import cookieParser from 'cookie-parser';

import { db } from '../database/todo-app/src/prisma/db.ts'
await db.connect({ url: process.env.DATABASE_URL })

const app = express();
const PORT = process.env.PORT || 5003

app.use(express.json());
app.use(cookieParser());

// Gives us the exact position of the current server.js file
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Tells express to server all files from /frontend folder as static assets or files. Any requests for the CSS file will be resolved to the CSS directory
app.use(express.static(path.join(__dirname, '../frontend')))

app.use('/auth', authRoutes);
app.use('/app', authMiddleware, appRoutes);

app.listen(PORT, () => console.log(`Server has started on ${PORT}`));