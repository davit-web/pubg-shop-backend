const express = require('express');
const fs = require('fs');
const cors = require('cors');
const app = express();
const PORT = 3000;

// 👇 ВСТАВЬ СВОИ ДАННЫЕ 👇
const BOT_TOKEN = '8357411235:AAGfiqijtVQAjztXkgUe3WUJ4rpNuM5h4wI'; 
const ADMIN_CHAT_ID = '5831720502'; 

app.use(cors());
app.use(express.json());

const DB_FILE = 'db.json';

// Чтение базы (Добавили массив promos)
function readDB() {
    if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify({ users: [], orders: [], promos: [] }));
    }
    const data = JSON.parse(fs.readFileSync(DB_FILE));
    if (!data.promos) data.promos = []; // Если старая база, добавляем поле
    return data;
}

function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// --- ПРОМОКОДЫ (НОВОЕ) ---

// 1. Админ создает промокод
app.post('/api/admin/create-promo', (req, res) => {
    const { code, amount } = req.body;
    const db = readDB();

    // Проверяем, есть ли уже такой
    if (db.promos.find(p => p.code === code)) {
        return res.json({ success: false, message: "Такой код уже есть!" });
    }

    const newPromo = {
        code: code,
        amount: parseInt(amount),
        usedBy: [] // Сюда будем писать ID тех, кто активировал
    };

    db.promos.push(newPromo);
    writeDB(db);
    res.json({ success: true });
});

// 2. Юзер активирует промокод
app.post('/api/use-promo', (req, res) => {
    const { userId, code } = req.body;
    const db = readDB();

    const promo = db.promos.find(p => p.code === code);
    const user = db.users.find(u => u.id === userId);

    if (!promo) {
        return res.json({ success: false, message: "Промокод не найден" });
    }
    if (promo.usedBy.includes(userId)) {
        return res.json({ success: false, message: "Вы уже активировали этот код!" });
    }
    if (!user) {
        return res.json({ success: false, message: "Пользователь не найден" });
    }

    // Начисляем баланс
    user.balance += promo.amount;
    // Записываем, что юзер использовал код
    promo.usedBy.push(userId);

    writeDB(db);
    res.json({ success: true, amount: promo.amount, newBalance: user.balance });
});

// --- ОСТАЛЬНЫЕ ФУНКЦИИ ---

app.post('/api/get-user', (req, res) => {
    const { userId, name } = req.body;
    const db = readDB();
    let user = db.users.find(u => u.id === userId);
    if (!user) {
        user = { id: userId, name: name, balance: 0 };
        db.users.push(user);
        writeDB(db);
    }
    const userOrders = db.orders ? db.orders.filter(o => o.userId === userId) : [];
    res.json({ user, orders: userOrders });
});

app.post('/api/new-order', async (req, res) => {
    const { userId, userName, item, price, method } = req.body;
    const db = readDB();
    if(!db.orders) db.orders = [];

    const newOrder = {
        id: Date.now(),
        userId, userName, item, price, method,
        status: 'new',
        date: new Date().toLocaleString()
    };
    db.orders.unshift(newOrder);
    writeDB(db);
    res.json({ success: true, order: newOrder });
});

app.get('/api/admin/orders', (req, res) => {
    res.json(readDB().orders || []);
});

app.post('/api/admin/update-order', (req, res) => {
    const { orderId } = req.body;
    const db = readDB();
    const order = db.orders.find(o => o.id === orderId);
    if (order) {
        order.status = order.status === 'new' ? 'done' : 'new';
        writeDB(db);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: 'Order not found' });
    }
});

// ПРОВЕРКА ID (Имитация или API) - оставь как было или удали, если используешь только имитацию на клиенте
app.post('/api/check-pubg-id', (req, res) => {
    res.json({ success: true, nickname: "Player" });
});

app.listen(PORT, () => {
    console.log(`🚀 Сервер запущен на порту ${PORT}`);
});