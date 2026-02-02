const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public')); // Serve frontend files

// Helper to read data
const readData = () => {
    if (!fs.existsSync(DATA_FILE)) {
        return { users: [], todos: {} };
    }
    const data = fs.readFileSync(DATA_FILE);
    return JSON.parse(data);
};

// Helper to write data
const writeData = (data) => {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// Signup
app.post('/api/signup', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Missing fields' });

    const data = readData();
    if (data.users.find(u => u.username === username)) {
        return res.status(400).json({ error: 'Username already exists' });
    }

    data.users.push({ username, password });
    writeData(data);
    res.json({ success: true, message: 'User created' });
});

// Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const data = readData();
    const user = data.users.find(u => u.username === username && u.password === password);

    if (user) {
        res.json({ success: true, username: user.username });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

// Get Todos
app.get('/api/todos', (req, res) => {
    const { username, date } = req.query; // date in YYYY-MM-DD format
    if (!username || !date) return res.status(400).json({ error: 'Missing parameters' });

    const data = readData();
    // Initialize user todos if not exists
    if (!data.todos[username]) {
        data.todos[username] = {};
    }
    
    // Return todos for that specific date (array of strings or objects)
    const dailyTodos = data.todos[username][date] || [];
    res.json({ todos: dailyTodos });
});

// Save Todo (Add/Delete/Update handled simply by replacing list for now, or just Adding)
// Let's implement ADD.
app.post('/api/todos', (req, res) => {
    const { username, date, todo } = req.body;
    if (!username || !date || !todo) return res.status(400).json({ error: 'Missing fields' });

    const data = readData();
    if (!data.todos[username]) data.todos[username] = {};
    if (!data.todos[username][date]) data.todos[username][date] = [];

    // Simple object structure for todo: { id, text, completed }
    const newTodo = { id: Date.now(), text: todo, completed: false };
    data.todos[username][date].push(newTodo);

    writeData(data);
    res.json({ success: true, todo: newTodo });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
