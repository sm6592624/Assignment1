require('dotenv').config();
const express = require('express');
const cors = require('cors');
const usersRouter = require('./routes/users');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/users', usersRouter);

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API server listening on port ${port}`));
