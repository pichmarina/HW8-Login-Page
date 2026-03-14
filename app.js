require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();

// Predefined users
const users = {
    "admin": {
        username: "admin",
        password: "password123",
        fullName: "System Administrator",
        email: "admin@university.edu",
        bio: "Managing the campus network infrastructure."
    },
    "student_dev": {
        username: "student_dev",
        password: "dev_password",
        fullName: "Jane Developer",
        email: "jane.d@student.edu",
        bio: "Full-stack enthusiast and coffee drinker."
    }
};

const COOKIE_SECRET  = process.env.COOKIE_SECRET;
const SESSION_SECRET = process.env.SESSION_SECRET;

// middleware setup
app.use(cookieParser(COOKIE_SECRET));

app.use(session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        maxAge: 1000 * 60 * 60 * 24  // 1 day
    }
}));

app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'public')));

app.set('view engine', 'hbs');
app.set('views', path.join(__dirname, 'views'));

function requireAuth(req, res, next) {
    if (req.session && req.session.user) {
        return next();
    }
    res.redirect('/login');
}

function getTheme(req) {
    const theme = req.signedCookies.theme;
    return (theme === 'dark') ? 'dark' : 'light';
}

app.get('/', (req, res) => {
    if (req.session && req.session.user) {
        return res.redirect('/profile');
    }
    res.redirect('/login');
});

app.get('/login', (req, res) => {
    if (req.session && req.session.user) {
        return res.redirect('/profile');
    }
    res.render('login', {
        theme: getTheme(req),
        error: req.query.error || null
    });
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;

    const user = users[username];

    if (!user || user.password !== password) {
        return res.redirect('/login?error=Invalid+username+or+password.');
    }

    req.session.user = {
        username: user.username,
        fullName: user.fullName,
        email:    user.email,
        bio:      user.bio
    };

    res.redirect('/profile');
});

app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Session destruction error:', err);
        }
        res.clearCookie('connect.sid');
        res.redirect('/login');
    });
});

app.get('/profile', requireAuth, (req, res) => {
    res.render('profile', {
        theme:    getTheme(req),
        fullName: req.session.user.fullName,
        email:    req.session.user.email,
        bio:      req.session.user.bio,
        username: req.session.user.username
    });
});

app.get('/toggle-theme', (req, res) => {
    const current = getTheme(req);
    const next    = (current === 'light') ? 'dark' : 'light';

    res.cookie('theme', next, {
        signed:   true,
        httpOnly: true,
        maxAge:   1000 * 60 * 60 * 24 * 365  // 1 year
    });

    const referer = req.get('Referer') || '/login';
    res.redirect(referer);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});