// ==========================================
// STARSMARKET — ЧАСТЬ 1 ИЗ 4
// ТОВАРЫ И АККАУНТЫ
// ==========================================

const products = [
    {id:1,name:"Наушники Pro",price:1500,category:"LITE",image:"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500"},
    {id:2,name:"Игровая мышь",price:900,category:"LITE",image:"https://images.unsplash.com/photo-1527814050087-3793815479db?w=500"},
    {id:3,name:"Клавиатура",price:1200,category:"LITE",image:"https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500"},
    {id:4,name:"Монитор Gaming",price:4000,category:"MEDIUM",image:"https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=500"},
    {id:5,name:"Гарнитура X",price:2000,category:"MEDIUM",image:"https://images.unsplash.com/photo-1583394838336-acd977736f90?w=500"},
    {id:6,name:"Игровое кресло",price:5000,category:"MEDIUM",image:"https://images.unsplash.com/photo-1598550476439-6847785fcea6?w=500"},
    {id:7,name:"Игровой компьютер",price:12000,category:"HIGH",image:"https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=500"},
    {id:8,name:"Gaming Setup",price:18000,category:"HIGH",image:"https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=500"},
    {id:9,name:"Премиум монитор",price:15000,category:"HIGH",image:"https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500"}
];


// 6 АДМИНИСТРАТОРОВ

const adminAccounts = [
    {id:"admin1",name:"Admin",password:"admin123"},
    {id:"admin2",name:"Admin2",password:"admin456"},
    {id:"admin3",name:"Admin3",password:"admin789"},
    {id:"admin4",name:"Admin4",password:"admin000"},
    {id:"admin5",name:"Admin5",password:"admin555"},
    {id:"admin6",name:"Admin6",password:"admin666"}
];


// СОЗДАНИЕ АККАУНТА

function createAccount(account,role) {
    return {
        id:account.id,
        name:account.name,
        password:account.password,
        birthday:null,
        registeredAt:role==="admin"?"Администратор":new Date().toLocaleString("ru-RU"),
        balance:0,
        history:[],
        cart:[],
        coinHistory:[],
        notifications:[],
        role:role
    };
}

const users=adminAccounts.map(admin=>
    createAccount(admin,"admin")
);


let currentUser = null;

async function restoreSession() {
    const { data, error } = await supabaseClient.auth.getUser();

    if (error || !data.user) {
        currentUser = null;
        return;
    }

    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("*")
        .eq("id", data.user.id)
        .single();

    if (profileError || !profile) {
        console.error("Ошибка загрузки профиля:", profileError);
        currentUser = null;
        return;
    }

    const { data: history, error: historyError } = await supabaseClient
        .from("purchase_history")
        .select("*")
        .eq("user_id", data.user.id)
        .order("created_at", { ascending: false });

    if (historyError) {
        console.error("Ошибка загрузки истории покупок:", historyError);
    }

    currentUser = {
        id: profile.id,
        name: profile.username,
        email: profile.email,
        role: profile.role,
        console.log("========== STARSMARKET ADMIN CHECK ==========");
console.log("Имя:", currentUser.name);
console.log("ID:", currentUser.id);
console.log("Роль из Supabase:", profile.role);
console.log("Роль пользователя:", currentUser.role);
console.log("Администратор:", isAdmin());
console.log("=============================================");
        balance: profile.balance ?? 0,
        birthday: profile.birthday ?? null,
        history: (history || []).map(purchase => ({
            date: purchase.created_at,
            items: purchase.items,
            total: purchase.total
        })),
        cart: [],
        coinHistory: [],
        notifications: []
    };
}
// ==========================================
// ЗАГРУЗКА ПОЛЬЗОВАТЕЛЕЙ ИЗ SUPABASE
// ==========================================

async function loadRegisteredUsers() {
    const { data, error } = await supabaseClient
        .from("profiles")
        .select("id, username, email, role, balance, birthday")
        .neq("role", "admin");

    if (error) {
        console.error("Ошибка загрузки пользователей:", error);
        alert("Не удалось загрузить список пользователей!");
        return [];
    }

    const userIds = (data || []).map(profile => profile.id);

    let histories = [];

    if (userIds.length > 0) {
        const { data: historyData, error: historyError } = await supabaseClient
            .from("purchase_history")
            .select("*")
            .in("user_id", userIds)
            .order("created_at", { ascending: false });

        if (historyError) {
            console.error("Ошибка загрузки историй участников:", historyError);
        } else {
            histories = historyData || [];
        }
    }

    return (data || []).map(profile => ({
        id: profile.id,
        name: profile.username,
        email: profile.email,
        role: profile.role,
        balance: profile.balance ?? 0,
        birthday: profile.birthday ?? null,
        history: histories
            .filter(purchase => purchase.user_id === profile.id)
            .map(purchase => ({
                date: purchase.created_at,
                items: purchase.items,
                total: purchase.total
            })),
        cart: [],
        coinHistory: [],
        notifications: []
    }));
}

let selectedCategory="LITE";


// ПРОВЕРКА РОЛИ

function isAdmin() {
    return currentUser!==null&&currentUser.role==="admin";
}

function getBalance(user) {
    return user.role==="admin"?Infinity:user.balance;
}

function getBalanceText(user) {
    return user.role==="admin"
        ?"∞"
        :user.balance.toLocaleString("ru-RU");
}


// ДЕНЬ РОЖДЕНИЯ И СКИДКА

function isValidBirthday(value) {
    if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const [year,month,day]=value.split("-").map(Number);
    const birthday=new Date(year,month-1,day);

    if(
        birthday.getFullYear()!==year||
        birthday.getMonth()!==month-1||
        birthday.getDate()!==day
    ) return false;

    const today=new Date();
    const minDate=new Date(
        today.getFullYear()-16,
        today.getMonth(),
        today.getDate()
    );

    return birthday>=minDate&&birthday<=today;
}

function getBirthdayDiscount(user,today=new Date()) {
    if(!user||!isValidBirthday(user.birthday)) return 0;

    const [year,month,day]=user.birthday.split("-").map(Number);
    if(today.getMonth()+1!==month||today.getDate()!==day) return 0;

    return Math.max(0,Math.min(16,today.getFullYear()-year));
}

function getEffectivePrice(price,user) {
    const discount=getBirthdayDiscount(user);
    return Math.max(0,Math.round(price*(100-discount)/100));
}

function renderBirthdayPrice(element,originalPrice,user) {
    if(!element) return;

    const discount=getBirthdayDiscount(user);
    if(discount>0) {
        const oldPrice=document.createElement("span");
        oldPrice.className="birthday-old-price";
        oldPrice.textContent=originalPrice.toLocaleString("ru-RU")+" монет";

        const newPrice=document.createElement("strong");
        newPrice.className="birthday-new-price";
        newPrice.textContent=getEffectivePrice(originalPrice,user).toLocaleString("ru-RU")+" монет";

        element.replaceChildren(oldPrice,newPrice);
    } else {
        element.textContent=originalPrice.toLocaleString("ru-RU")+" монет";
    }
}


// СОХРАНЕНИЕ
// СОХРАНЕНИЕ ДАННЫХ


function saveData() {
    // Сохраняем локальные административные аккаунты
    localStorage.setItem("starsMarketUsers", JSON.stringify(users));
}


// ЗАГРУЗКА

function loadData() {
    const savedData=localStorage.getItem("starsMarketUsers");
    if(!savedData) return;

    try {
        const savedUsers=JSON.parse(savedData);
        if(!Array.isArray(savedUsers)) return;

        savedUsers.forEach(saved=>{
            if(!saved||typeof saved!=="object") return;

            const admin=users.find(user=>
                user.id===saved.id&&user.role==="admin"
            );

            if(admin) {
                if(Array.isArray(saved.history)) admin.history=saved.history;
                if(Array.isArray(saved.cart)) admin.cart=saved.cart;
                if(Array.isArray(saved.coinHistory)) admin.coinHistory=saved.coinHistory;
                if(Array.isArray(saved.notifications)) admin.notifications=saved.notifications;
                return;
            }

            if(saved.role!=="user") return;
            if(typeof saved.id!=="string") return;
            if(typeof saved.name!=="string") return;
            if(typeof saved.password!=="string") return;

            if(!/^[a-zA-Z0-9_]{3,16}$/.test(saved.name)) return;
            if(saved.password.length<6) return;

            if(adminAccounts.some(admin=>
                admin.name.toLowerCase()===saved.name.toLowerCase()
            )) return;

            if(users.some(user=>
                user.id===saved.id||
                user.name.toLowerCase()===saved.name.toLowerCase()
            )) return;

            users.push({
                id:saved.id,
                name:saved.name,
                password:saved.password,
                birthday:isValidBirthday(saved.birthday)?saved.birthday:null,
                registeredAt:saved.registeredAt||"Дата неизвестна",
                balance:Number.isSafeInteger(saved.balance)&&saved.balance>=0?saved.balance:0,
                history:Array.isArray(saved.history)?saved.history:[],
                cart:Array.isArray(saved.cart)?saved.cart:[],
                coinHistory:Array.isArray(saved.coinHistory)?saved.coinHistory:[],
                notifications:Array.isArray(saved.notifications)?saved.notifications:[],
                role:"user"
            });
        });
    } catch(error) {
        console.error("Ошибка загрузки:",error);
    }
}

// Данные теперь будем загружать из Supabase


// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ

function getElement(selector) {
    return document.querySelector(selector);
}

function setText(selector,value) {
    const element=getElement(selector);
    if(element) element.textContent=value;
}

// ==========================================
// STARSMARKET — ЧАСТЬ 2 ИЗ 4
// РЕГИСТРАЦИЯ, ВХОД, КАТАЛОГ И КОРЗИНА
// ==========================================

const loginForm=getElement("#loginForm");

const registerForm=getElement("#registerForm");


// Показать/скрыть пароль по нажатию на глазик.
document.querySelectorAll(".password-toggle").forEach(button => {
    button.addEventListener("click", () => {
        const input = getElement("#" + button.dataset.passwordTarget);
        if (!input) return;

        const isVisible = input.type === "text";
        input.type = isVisible ? "password" : "text";
        button.textContent = isVisible ? "👁" : "🙈";
        button.setAttribute("aria-label", isVisible ? "Показать пароль" : "Скрыть пароль");
        button.setAttribute("aria-pressed", String(!isVisible));
    });
});


getElement("#showRegister")?.addEventListener("click",event=>{
    event.preventDefault();
    loginForm.hidden=true;
    registerForm.hidden=false;
});

getElement("#showLogin")?.addEventListener("click",event=>{
    event.preventDefault();
    registerForm.hidden=true;
    loginForm.hidden=false;
});


// РЕГИСТРАЦИЯ


// РЕГИСТРАЦИЯ С АВТОМАТИЧЕСКИМ ВХОДОМ

async function registerUser() {
    const name = getElement("#registerUsername").value.trim();
    const password = getElement("#registerPassword").value;
    const error = getElement("#registerError");
    const button = getElement("#registerButton");

    if (!/^[a-zA-Z0-9_]{3,16}$/.test(name)) {
        error.textContent = "Некорректный логин!";
        return;
    }

    if (password.length < 6) {
        error.textContent = "Пароль минимум 6 символов!";
        return;
    }

    const email = name.toLowerCase() + "@starsmarket.local";

    if (button) button.disabled = true;
    error.textContent = "";

    try {
        const { data, error: authError } =
            await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    data: { username: name }
                }
            });

        if (authError) throw authError;

        // Проверяем, создал ли Supabase сессию
        if (!data.session) {
            error.textContent =
                "Аккаунт создан, но автоматический вход недоступен. " +
                "Проверь настройки подтверждения регистрации в Supabase.";
            return;
        }

        // Загружаем профиль нового пользователя
        await restoreSession();

        if (!currentUser) {
            error.textContent =
                "Аккаунт создан, но профиль пока не загрузился. " +
                "Попробуй войти через форму входа.";
            return;
        }

        // Открываем личный кабинет
        getElement("#registerPassword").value = "";
        getElement("#loginPassword").value = "";

        if (getElement("#loginScreen")) {
            getElement("#loginScreen").style.display = "none";
        }

        if (getElement("#app")) {
            getElement("#app").hidden = false;
        }

        registerForm.hidden = true;
        loginForm.hidden = false;

        updateBalance();
        renderProducts();
        renderCart();
        renderHistory();
        renderNotifications();

        await updateAdminPanel();

        showPage("home");
        applyUserDesign();
        playBirthdayMusic();

        alert("Регистрация успешна! Добро пожаловать в StarsMarket!");

    } catch (err) {
        console.error("Ошибка регистрации:", err);
        error.textContent = err.message || "Ошибка регистрации!";
    } finally {
        if (button) button.disabled = false;
    }
}

getElement("#registerButton")?.addEventListener("click", registerUser);

// ВХОД

async function login() {
    const username = getElement("#loginUsername").value.trim();
    const password = getElement("#loginPassword").value;
    const error = getElement("#loginError");

    const email = username.trim().toLowerCase().includes("@")
    ? username.trim().toLowerCase()
    : username.trim().toLowerCase() + "@starsmarket.local";

    const { error: authError } =
        await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

    if (authError) {
        error.textContent = "Неверный логин или пароль!";
        return;
    }

    await restoreSession();

    if (!currentUser) {
        error.textContent = "Не удалось загрузить профиль!";
        return;
    }

    error.textContent = "";

    getElement("#loginPassword").value = "";
    getElement("#loginScreen").style.display = "none";
    getElement("#app").hidden = false;

    updateBalance();
    renderProducts();
    renderCart();
    renderHistory();
    renderNotifications();
    await updateAdminPanel();
    showPage("home");
    applyUserDesign();
    playBirthdayMusic();
}

getElement("#loginButton")?.addEventListener("click", login);
// ВЫХОД

async function logout() {
    await supabaseClient.auth.signOut();
    currentUser = null;
    location.reload();
}

getElement("#logoutButton")?.addEventListener("click",logout);
// ВЫХОД АДМИНИСТРАТОРА ИЗ АДМИН-ПАНЕЛИ
getElement("#adminLogoutButton")?.addEventListener("click", () => {
    if (!isAdmin()) return;

    logout();
});
getElement("#logoutNavButton")?.addEventListener("click",logout);
// ЗВУКИ КОРЗИНЫ

function playCartAddSound() {
    const sound = getElement("#cartAddSound");
    if (!sound) return;

    sound.currentTime = 0;
    sound.play().catch(() => {});
}

function playCartRemoveSound() {
    const sound = getElement("#cartRemoveSound");
    if (!sound) return;

    sound.currentTime = 0;
    sound.play().catch(() => {});
}
// КАТАЛОГ

function renderProducts() {
    const container = getElement(".products");
    if (!container) return;

    container.innerHTML = "";

    products.filter(p => p.category === selectedCategory).forEach(product => {
        const card = document.createElement("div");
        card.className = "product-card";

        const img = document.createElement("img");
        img.src = product.image;
        img.alt = product.name;

        const title = document.createElement("h3");
        title.textContent = product.name;

        const price = document.createElement("p");
        renderBirthdayPrice(price, product.price, currentUser);

        const cartItem = currentUser?.cart?.find(item => item.id === product.id);
        const quantity = cartItem ? cartItem.quantity : 0;

        const counter = document.createElement("div");
        counter.className = "product-quantity";

        const minus = document.createElement("button");
        minus.className = "quantity-minus";
        minus.textContent = "−";
        minus.disabled = quantity === 0;
        minus.addEventListener("click", () => {
            changeProductQuantity(product.id, -1);
        });

        const count = document.createElement("span");
        count.className = "quantity-count";
        count.textContent = quantity;

        const plus = document.createElement("button");
        plus.className = "quantity-plus";
        plus.textContent = "+";
        plus.addEventListener("click", () => {
            addToCart(product.id);
        });

        counter.append(minus, count, plus);
        card.append(img, title, price, counter);
        container.appendChild(card);
    });
}


// КАТЕГОРИИ

document.querySelectorAll(".category").forEach(button=>{
    button.addEventListener("click",()=>{
        selectedCategory=button.dataset.category;

        document.querySelectorAll(".category").forEach(item=>
            item.classList.remove("active")
        );

        button.classList.add("active");
        renderProducts();
    });
});


// КОРЗИНА

function addToCart(productId) {
    if (!currentUser) return;

    const product = products.find(p => p.id === productId);
    if (!product) return;

    const existing = currentUser.cart.find(item => item.id === productId);

    if (existing) {
        existing.quantity++;
    } else {
        currentUser.cart.push({ id: productId, quantity: 1 });
    }

    playCartAddSound();

    saveData();
    renderCart();
    renderProducts();

    addNotification("Добавлен товар: " + product.name, "info");

    if (isAdmin()) renderAdminCarts();
}

function changeProductQuantity(productId, change) {
    if (!currentUser) return;

    const item = currentUser.cart.find(item => item.id === productId);
    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        currentUser.cart = currentUser.cart.filter(
            item => item.id !== productId
        );
    }

    if (change < 0) {
        playCartRemoveSound();
    }

    saveData();
    renderCart();
    renderProducts();

    if (isAdmin()) renderAdminCarts();
}

function removeFromCart(productId) {
    if (!currentUser) return;

    playCartRemoveSound();

    currentUser.cart = currentUser.cart.filter(
        item => item.id !== productId
    );

    saveData();
    renderCart();
    renderProducts();

    if (isAdmin()) renderAdminCarts();
}

function renderCart() {
    if (!currentUser) return;

    const container = getElement("#cartItems");
    const totalElement = getElement("#cartTotal");
    const cartCount = getElement("#cartCount");

    // Счётчик обновляем независимо от содержимого корзины
    if (cartCount) {
        const count = (currentUser.cart || []).reduce(
            (sum, item) => sum + item.quantity,
            0
        );

        cartCount.textContent = count > 99 ? "99+" : count;
        cartCount.style.display = count > 0 ? "inline-flex" : "none";
    }

    if (!container || !totalElement) return;

    container.innerHTML = "";
    let total = 0;

    (currentUser.cart || []).forEach(item => {
        const product = products.find(p => p.id === item.id);
        if (!product) return;

        const discountedUnitPrice = getEffectivePrice(
            product.price,
            currentUser
        );

        const itemTotal = discountedUnitPrice * item.quantity;
        total += itemTotal;

        const row = document.createElement("div");
        row.className = "cart-item";

        const name = document.createElement("span");
        name.textContent = product.name + " × " + item.quantity;

        const price = document.createElement("span");

        if (getBirthdayDiscount(currentUser) > 0) {
            const oldPrice = document.createElement("s");
            oldPrice.className = "birthday-old-price";
            oldPrice.textContent =
                (product.price * item.quantity).toLocaleString("ru-RU") + " 🪙";

            const newPrice = document.createElement("strong");
            newPrice.className = "birthday-new-price birthday-cart-price";
            newPrice.textContent =
                itemTotal.toLocaleString("ru-RU") + " 🪙";

            price.append(oldPrice, newPrice);
        } else {
            price.textContent = itemTotal.toLocaleString("ru-RU") + " 🪙";
        }

        const remove = document.createElement("button");
        remove.textContent = "Удалить";
        remove.addEventListener("click", () => removeFromCart(item.id));

        row.append(name, price, remove);
        container.appendChild(row);
    });

    if (!currentUser.cart.length) {
        container.textContent = "Корзина пока пустая.";
    }

    totalElement.textContent = total.toLocaleString("ru-RU");
}

// ==========================================
// STARSMARKET — ЧАСТЬ 3 ИЗ 4
// ПОКУПКИ, БАЛАНС И УВЕДОМЛЕНИЯ
// ==========================================

// ОБНОВЛЕНИЕ БАЛАНСА
// ОБНОВЛЕНИЕ БАЛАНСА И ДАТЫ РОЖДЕНИЯ

function updateBalance() {
    if (!currentUser) return;

    setText("#headerBalance", getBalanceText(currentUser));
    setText("#accountBalance", getBalanceText(currentUser));
    setText("#accountName", currentUser.name);
    setText("#accountRole", isAdmin() ? "Администратор" : "Пользователь");

    const birthdayInput = getElement("#birthdayInput");
    const saveBirthdayButton = getElement("#saveBirthdayButton");
    const birthdayMessage = getElement("#birthdayMessage");

    const hasBirthday = Boolean(currentUser.birthday);

    if (birthdayInput) {
        birthdayInput.value = currentUser.birthday || "";
        birthdayInput.disabled = hasBirthday;
    }

    if (saveBirthdayButton) {
        saveBirthdayButton.hidden = hasBirthday;
        saveBirthdayButton.disabled = hasBirthday;
    }

    if (birthdayMessage) {
        birthdayMessage.textContent = hasBirthday
            ? "Дата рождения сохранена. Изменить её может только администратор."
            : "Укажи дату рождения. После сохранения изменить её сможет только администратор.";
    }
}


// СОХРАНЕНИЕ ДАТЫ РОЖДЕНИЯ УЧАСТНИКОМ

async function saveBirthday() {
    if (!currentUser) {
        alert("Сначала войдите в аккаунт.");
        return;
    }

    if (currentUser.birthday) {
        alert("Дата рождения уже сохранена. Изменить её может только администратор.");
        return;
    }

    const birthdayInput = getElement("#birthdayInput");
    const button = getElement("#saveBirthdayButton");

    if (!birthdayInput || !birthdayInput.value) {
        alert("Сначала выберите дату рождения.");
        return;
    }

    const birthday = birthdayInput.value;

    if (!isValidBirthday(birthday)) {
        alert("Неверная дата. Разрешённый возраст — от 0 до 16 лет. Будущая дата запрещена.");
        return;
    }

    if (button) button.disabled = true;

    try {
        const { data, error } = await supabaseClient.rpc(
            "set_my_birthday",
            {
                p_birthday: birthday
            }
        );

        if (error) throw error;

        if (data !== true) {
            throw new Error("Сервер не подтвердил сохранение даты.");
        }

        currentUser.birthday = birthday;

        updateBalance();
        renderProducts();
        renderCart();

        alert("Дата рождения успешно сохранена!");

    } catch (error) {
        console.error("Ошибка сохранения даты рождения:", error);

        alert("Не удалось сохранить дату рождения: " + error.message);

        if (button) button.disabled = false;
    }
}

getElement("#saveBirthdayButton")?.addEventListener("click", saveBirthday);
// МУЗЫКА
function playBirthdayMusic() {
    if (!currentUser) return;

    const lobbyMusic = getElement("#iljasLobbyMusic");
    const birthdayMusic = getElement("#birthdaySound");

    const isIljas =
        currentUser.name.trim().toLowerCase() === "iljas";

    const isBirthday =
        getBirthdayDiscount(currentUser) > 0;

    // Останавливаем обе дорожки перед выбором нужной.
    [lobbyMusic, birthdayMusic].forEach(music => {
        if (music) {
            music.pause();
            music.currentTime = 0;
        }
    });

    let musicToPlay = null;

    if (isIljas && !isBirthday) {
        musicToPlay = lobbyMusic;
    } else if (isBirthday) {
        musicToPlay = birthdayMusic;
    }

    if (musicToPlay) {
        musicToPlay.play().catch(error => {
            console.warn("Автовоспроизведение музыки заблокировано:", error);
        });
    }
}

function stopBirthdayMusic() {
    const lobbyMusic = getElement("#iljasLobbyMusic");
    const birthdayMusic = getElement("#birthdaySound");

    [lobbyMusic, birthdayMusic].forEach(music => {
        if (music) {
            music.pause();
            music.currentTime = 0;
        }
    });
}

// ЗВУК УСПЕШНОЙ ОПЛАТЫ
function playPaymentSound() {
    const sound = getElement("#paymentSound");

    if(!sound) return;

    sound.currentTime = 0;

    sound.play().catch(error => {
        console.warn("Не удалось воспроизвести звук оплаты:",error);
    });
}


// АНИМАЦИЯ УСПЕШНОЙ ПОКУПКИ
// АНИМАЦИЯ УСПЕШНОЙ ПОКУПКИ
function showPaymentSuccess(total) {
    document.querySelector(".payment-success")?.remove();

    const overlay = document.createElement("div");
    overlay.className = "payment-success";

    overlay.innerHTML = `
        <div class="payment-success-check">✓</div>
        <h2>Оплата успешна</h2>
        <p>Покупка оформлена</p>
        <strong>−${total.toLocaleString("ru-RU")} 🪙</strong>
    `;

    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
        overlay.classList.add("payment-success-visible");
    });

    setTimeout(() => {
        overlay.classList.remove("payment-success-visible");

        setTimeout(() => {
            overlay.remove();
        }, 500);

    }, 1900);
}


// ПОКУПКА



getElement("#buyAllButton")?.addEventListener("click", async () => {
    if (!currentUser) return;

    if (!currentUser.cart.length) {
        alert("Корзина пустая!");
        return;
    }

    const button = getElement("#buyAllButton");
    if (button) button.disabled = true;

    try {
        const items = currentUser.cart.map(item => ({
            id: item.id,
            quantity: item.quantity
        }));

        const { data, error } = await supabaseClient.rpc(
            "purchase_products",
            { p_items: items }
        );

        if (error) throw error;

        if (!data || data.success !== true) {
            throw new Error("Сервер не подтвердил покупку");
        }

        const purchasedItems = currentUser.cart.map(item => {
            const product = products.find(p => p.id === item.id);

            if (!product) {
                throw new Error("Товар не найден");
            }

            const price = Math.round(
                product.price * (100 - data.discount) / 100
            );

            return {
                id: product.id,
                name: product.name,
                quantity: item.quantity,
                price: price,
                originalPrice: product.price
            };
        });

        currentUser.balance = data.balance_after;

// Сохраняем покупку в Supabase
const { data: savedPurchase, error: historyError } = await supabaseClient
    .from("purchase_history")
    .insert({
        user_id: currentUser.id,
        items: purchasedItems,
        total: data.total
    })
    .select()
    .single();

if (historyError) {
    console.error("Ошибка сохранения истории покупки:", historyError);
    alert(
        "Баланс списан, но история не сохранилась. Сообщи администратору!"
    );
    return;
}

// Обновляем историю в памяти
currentUser.history = currentUser.history || [];

currentUser.history.unshift({
    date: savedPurchase.created_at,
    items: savedPurchase.items,
    total: savedPurchase.total
});

currentUser.cart = [];

        saveData();
        addNotification("Покупка успешно оформлена!");

        updateBalance();
        renderCart();
        renderHistory();
        await updateAdminPanel();

        playPaymentSound();
        showPaymentSuccess(data.total);

    } catch (error) {
        console.error("Ошибка покупки:", error);
        alert("Не удалось оформить покупку: " + error.message);
    } finally {
        if (button) button.disabled = false;
    }
});


// ИСТОРИЯ

function renderHistory() {
    if (!currentUser) return;

    const container = getElement("#purchaseHistory");
    if (!container) {
        console.error("Не найден элемент #purchaseHistory");
        return;
    }

    container.innerHTML = "";

    const history = Array.isArray(currentUser.history)
        ? currentUser.history
        : [];

    if (history.length === 0) {
        container.textContent = "Покупок пока нет.";
        return;
    }

    // Supabase уже возвращает новые покупки первыми
    history.forEach(purchase => {
        const item = document.createElement("div");
        item.className = "purchase-history-item";

        const date = document.createElement("p");
        date.textContent = "Дата: " +
            new Date(purchase.date).toLocaleString("ru-RU");

        const names = document.createElement("p");

        names.textContent = (purchase.items || []).map(p =>
            p.name + " × " + p.quantity
        ).join(", ");

        const total = document.createElement("p");
        total.textContent =
            "Сумма: " +
            Number(purchase.total).toLocaleString("ru-RU") +
            " монет";

        item.append(date, names, total);
        container.appendChild(item);
    });
}

// УВЕДОМЛЕНИЯ

function addNotificationForUser(user,message,type="info") {
    if(!user) return;

    if(!Array.isArray(user.notifications))
        user.notifications=[];

    user.notifications.unshift({
        id:Date.now()+Math.random(),
        message:message,
        type:type,
        date:new Date().toLocaleString("ru-RU"),
        read:false
    });

    user.notifications=user.notifications.slice(0,50);
    saveData();

    if(currentUser&&currentUser.id===user.id)
        renderNotifications();
}

function addNotification(message,type="info") {
    addNotificationForUser(currentUser,message,type);
}

function renderNotifications() {
    if(!currentUser) return;

    const container=getElement("#notificationsList");
    const counter=getElement("#notificationCount");

    if(!container||!counter) return;

    container.innerHTML="";

    const notifications=currentUser.notifications||[];
    const unread=notifications.filter(n=>!n.read).length;

    counter.textContent=unread;
    counter.style.display=unread>0?"inline-flex":"none";

    if(!notifications.length) {
        container.textContent="Уведомлений пока нет.";
        return;
    }

    notifications.forEach(notification=>{
        const item=document.createElement("div");
        item.className="notification-item";

        if(!notification.read) item.classList.add("unread");

        const message=document.createElement("p");
        message.textContent=notification.message;

        const date=document.createElement("small");
        date.textContent=notification.date;

        item.append(message,date);
        container.appendChild(item);
    });
}

function markNotificationsRead() {
    if(!currentUser) return;

    currentUser.notifications.forEach(n=>n.read=true);
    saveData();
    renderNotifications();
}

function clearNotifications() {
    if(!currentUser) return;

    currentUser.notifications=[];
    saveData();
    renderNotifications();
}


// НАВИГАЦИЯ

function showPage(pageId) {
    if(!currentUser) return;

    const page=getElement("#"+pageId);
    if(!page) return;
    const categories = getElement(".categories");

    if(categories) {
    categories.style.display = pageId === "home" ? "flex" : "none";
    }

    document.querySelectorAll(".page-section").forEach(item=>
        item.classList.remove("active-page")
    );

    page.classList.add("active-page");

    document.querySelectorAll(".nav-item").forEach(button=>
        button.classList.toggle("active",button.dataset.page===pageId)
    );

    if(pageId==="admin") {
        getElement("#adminDenied").style.display=isAdmin()?"none":"block";
        getElement("#adminPanel").style.display=isAdmin()?"block":"none";
    }
}

document.querySelectorAll(".nav-item").forEach(button=>{
    button.addEventListener("click",()=>{
        if(currentUser) showPage(button.dataset.page);
    });
});

// ==========================================
// STARSMARKET — ЧАСТЬ 4 ИЗ 4
// АДМИН-ПАНЕЛЬ И УПРАВЛЕНИЕ МОНЕТАМИ
// ==========================================

// ОБНОВЛЕНИЕ АДМИН-ПАНЕЛИ

async function updateAdminPanel() {
    const panel=getElement("#adminPanel");
    const denied=getElement("#adminDenied");
    const button=getElement("#adminNavButton");

    if(!panel) return;

    const accountButton = getElement("#accountNavButton");
    const logoutNavButton = getElement("#logoutNavButton");

    if(!isAdmin()) {
    panel.style.display="none";
    if(denied) denied.style.display="block";
    if(button) button.style.display="none";
    if(accountButton) accountButton.style.display="flex";
    if(logoutNavButton) logoutNavButton.style.display="flex";
    return;
}

    panel.style.display="block";

    if(denied) denied.style.display="none";
    if(button) button.style.display="flex";
    if(accountButton) accountButton.style.display="none";
    if(logoutNavButton) logoutNavButton.style.display="none";

    registeredUsersCache = await loadRegisteredUsers();

    renderAdminUsers();
    renderAdminProducts();
    renderAdminCarts();
    renderAdminPurchases();
    renderTargetUsers();
}
// УЧАСТНИКИ

function renderAdminUsers() {
    if(!isAdmin()) return;

    const container=getElement("#adminUsers");
    if(!container) return;

    container.innerHTML="";
        getRegisteredUsers().forEach(user=>{
        const item=document.createElement("div");
        item.dataset.userId=user.id;

        const title=document.createElement("h3");
        title.textContent=user.name;

        const info=document.createElement("p");
        info.textContent="ID: "+user.id+" | Баланс: "+user.balance+" | Покупок: "+user.history.length;

        const details=document.createElement("button");
        details.textContent="Подробнее";
        details.addEventListener("click",()=>showUserDetails(user.id));

        item.append(title,info,details);
        container.appendChild(item);
    });

    if(!getRegisteredUsers().length)
        container.textContent="Участников пока нет.";
}
let registeredUsersCache = [];

function getRegisteredUsers() {
    return registeredUsersCache;
}

// ИСТОРИЯ УЧАСТНИКА

async function showUserDetails(userId) {
    if(!isAdmin()) return;

    const user=getRegisteredUsers().find(user=>user.id===userId);
    if(!user) return;

    const container=getElement("#adminUsers");
    if(!container) return;

    const card=[...container.children].find(
        item=>item.dataset.userId===userId
    );

    if(!card) return;

    // Удаляем предыдущую открытую информацию
    const oldPanel=card.querySelector(".admin-user-details");
    if(oldPanel) {
        oldPanel.remove();
        return;
    }

    const panel=document.createElement("div");
    panel.className="admin-user-details";

    const birthdayRow=document.createElement("div");
    birthdayRow.className="admin-birthday-row";

    const birthdayText=document.createElement("span");
    birthdayText.textContent="Дата рождения: "+(user.birthday||"не указана");

    const editButton=document.createElement("button");
    editButton.type="button";
    editButton.className="admin-birthday-edit";
    editButton.textContent="Изменить дату";

   editButton.addEventListener("click", async () => {
    if (!isAdmin()) return;

    const newBirthday = prompt(
        "Введите новую дату рождения (ГГГГ-ММ-ДД):",
        user.birthday || ""
    );

    if (newBirthday === null) return;

    const value = newBirthday.trim();

    if (!isValidBirthday(value)) {
        alert("Неверная дата. Разрешённый возраст — от 0 до 16 лет. Будущая дата запрещена.");
        return;
    }

    editButton.disabled = true;

    try {
        const { data, error } = await supabaseClient.rpc(
            "admin_set_user_birthday",
            {
                p_user_id: user.id,
                p_birthday: value
            }
        );

        if (error) throw error;

        if (data !== true) {
            throw new Error("Supabase не подтвердил сохранение даты.");
        }

        // Обновляем данные в админ-панели
        user.birthday = value;

        birthdayText.textContent = "Дата рождения: " + value;

        if (currentUser && currentUser.id === user.id) {
            currentUser.birthday = value;
            updateBalance();
        }

        renderProducts();
        renderCart();

        alert("Дата рождения успешно сохранена в Supabase!");

    } catch (error) {
        console.error("Ошибка изменения даты рождения:", error);
        alert("Не удалось сохранить дату: " + error.message);
    } finally {
        editButton.disabled = false;
    }
});
    birthdayRow.append(birthdayText,editButton);

    const info=document.createElement("p");
    info.textContent=
        "ID: "+user.id+
        "\nРегистрация: "+user.registeredAt+
        "\nБаланс: "+user.balance+
        "\nПокупок: "+user.history.length;

    const historyTitle=document.createElement("h4");
    historyTitle.textContent="История покупок";

    const history=document.createElement("div");

    if(!user.history.length) {
        history.textContent="Покупок пока нет.";
    } else {
        user.history.forEach(purchase=>{
            const entry=document.createElement("p");
            entry.textContent=
                purchase.date+" — "+
                purchase.items.map(p=>p.name+" × "+p.quantity).join(", ")+
                " — Сумма: "+purchase.total;
            history.appendChild(entry);
        });
    }

    const coinsTitle=document.createElement("h4");
    coinsTitle.textContent="Операции с монетами";

    const coins=document.createElement("div");

   coins.textContent = "Загрузка истории операций...";

    panel.append(
        birthdayRow,
        info,
        historyTitle,
        history,
        coinsTitle,
        coins
    );

    card.appendChild(panel);
        // Загружаем историю операций из Supabase
    const { data: transactions, error } = await supabaseClient
        .from("coin_transactions")
        .select("operation, amount, balance_before, balance_after, reason, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

    coins.innerHTML = "";

    if (error) {
        console.error("Ошибка загрузки истории монет:", error);
        coins.textContent = "Не удалось загрузить историю операций.";
        return;
    }

    if (!transactions || transactions.length === 0) {
        coins.textContent = "Операций пока нет.";
        return;
    }

    transactions.forEach(entry => {
        const row = document.createElement("p");

        const operationName =
            entry.operation === "add" ? "Начисление" : "Списание";

        const date = new Date(entry.created_at).toLocaleString("ru-RU");

        row.textContent =
            operationName + ": " + entry.amount + " монет" +
            " | Было: " + entry.balance_before +
            " | Стало: " + entry.balance_after +
            " | Причина: " + (entry.reason || "не указана") +
            " | Дата: " + date;

        coins.appendChild(row);
    });
}


// ТОВАРЫ

function renderAdminProducts() {
    if(!isAdmin()) return;

    const container=getElement("#adminProducts");
    if(!container) return;

    container.innerHTML="";

    products.forEach(product=>{
        const item=document.createElement("div");
        item.textContent=product.name+" | "+product.category+" | "+product.price+" монет";
        container.appendChild(item);
    });
}


// КОРЗИНЫ

function renderAdminCarts() {
    if(!isAdmin()) return;

    const container=getElement("#adminCarts");
    if(!container) return;

    container.innerHTML="";

    getRegisteredUsers().forEach(user=>{
        const item=document.createElement("div");
        item.textContent=user.name+": "+
            (user.cart.length
                ?user.cart.map(cartItem=>{
                    const p=products.find(product=>product.id===cartItem.id);
                    return p?p.name+" × "+cartItem.quantity:"Неизвестный товар";
                }).join(", ")
                :"Корзина пустая");

        container.appendChild(item);
    });
}


// ПОКУПКИ

function renderAdminPurchases() {
    if (!isAdmin()) return;

    const container = getElement("#adminPurchases");
    if (!container) return;

    container.innerHTML = "";

    const purchases = [];

    getRegisteredUsers().forEach(user => {
        (user.history || []).forEach(purchase => {
            purchases.push({
                ...purchase,
                userName: user.name
            });
        });
    });

    purchases.sort((a, b) =>
        new Date(b.date) - new Date(a.date)
    );

    if (!purchases.length) {
        container.textContent = "Покупок пока нет.";
        return;
    }

    purchases.forEach(purchase => {
        const item = document.createElement("div");

        item.className = "admin-purchase-item";

        item.textContent =
            "Покупатель: " + purchase.userName +
            " | " +
            new Date(purchase.date).toLocaleString("ru-RU") +
            " | " +
            (purchase.items || []).map(p =>
                p.name + " × " + p.quantity
            ).join(", ") +
            " | Сумма: " + purchase.total + " монет";

        container.appendChild(item);
    });
}


// ВЫБОР ЛЮБОГО АККАУНТА

function renderTargetUsers() {
    if(!isAdmin()) return;

    const select=getElement("#targetUser");
    if(!select) return;

    const previous=select.value;
    select.innerHTML="";

    const allTargets = [
    ...users.filter(user => user.role === "admin"),
    ...getRegisteredUsers()
    ];

    allTargets.forEach(user => {
        const option=document.createElement("option");
        option.value=user.id;
        option.textContent=user.name+
            (user.role==="admin"?" (Администратор)":" (Участник)");
        select.appendChild(option);
    });

    if(allTargets.some(user=>user.id===previous)) {
    select.value=previous;
}
}

// УНИВЕРСАЛЬНОЕ ИЗМЕНЕНИЕ БАЛАНСА


async function changeUserCoins(targetId, amount, reason, operation) {
    if (!isAdmin()) {
        alert("Нет доступа.");
        return false;
    }

    amount = Number(amount);
    reason = String(reason || "").trim();

    if (!Number.isSafeInteger(amount) || amount <= 0) {
        alert("Укажи корректное количество монет.");
        return false;
    }

    if (!reason) {
        alert("Укажи причину операции.");
        return false;
    }

    if (operation !== "give" && operation !== "take") {
        alert("Неизвестная операция.");
        return false;
    }

    const { data, error } = await supabaseClient.rpc(
        "admin_change_user_coins",
        {
            p_target_user_id: targetId,
            p_amount: amount,
            p_reason: reason,
            p_operation: operation === "give" ? "add" : "subtract"
        }
    );

    if (error) {
        console.error("Ошибка изменения баланса:", error);
        alert("Не удалось изменить баланс: " + error.message);
        return false;
    }

    const result = Array.isArray(data) ? data[0] : data;

    if (!result) {
        alert("Supabase не вернул результат операции.");
        return false;
    }

    const newBalance = Number(result.balance_after);

    const cachedUser = registeredUsersCache.find(
        user => user.id === targetId
    );

    if (cachedUser) {
        cachedUser.balance = newBalance;
    }

    await updateAdminPanel();

    alert(
        operation === "give"
            ? `Начислено ${amount} монет. Новый баланс: ${newBalance}`
            : `Списано ${amount} монет. Новый баланс: ${newBalance}`
    );

    return true;
}

// НАЧИСЛЕНИЕ

getElement("#giveCoinsButton")?.addEventListener("click", async ()=>{
    if(!isAdmin()) return;

    const target=getElement("#targetUser").value;
    const amount=Number(getElement("#coinAmount").value);
    const reason=getElement("#coinReason").value.trim();

    if(await changeUserCoins(target,amount,reason,"give")) {
        getElement("#coinAmount").value="";
        getElement("#coinReason").value="";
    }
});


// СПИСАНИЕ

getElement("#takeCoinsButton")?.addEventListener("click", async ()=>{
    if(!isAdmin()) return;

    const target=getElement("#targetUser").value;
    const amount=Number(getElement("#coinAmount").value);
    const reason=getElement("#coinReason").value.trim();

    if(await changeUserCoins(target,amount,reason,"take")) {
        getElement("#coinAmount").value="";
        getElement("#coinReason").value="";
    }
});


// СБРОС

function resetTestData() {
    if(!isAdmin()) return;

    if(!confirm("Удалить все зарегистрированные аккаунты и данные?"))
        return;

    localStorage.removeItem("starsMarketUsers");
    location.reload();
}
getElement("#deleteAllDataButton")?.addEventListener("click", () => {
    if (!currentUser || currentUser.name !== "ILjas") {
        alert("Нет доступа!");
        return;
    }

    const enteredCode = prompt("Введите секретный код:");

    if (enteredCode === null) return;

    // Впиши свой секретный код самостоятельно.
    if (enteredCode !== "ТВОЙ_СЕКРЕТНЫЙ_КОД") {
        alert("Неверный код!");
        return;
    }

    if (!confirm("Удалить все данные без возможности восстановления?")) {
        return;
    }

    localStorage.removeItem("starsMarketUsers");
    localStorage.removeItem("starsMarketCurrentUser");

    location.reload();
});

// ЗАПУСК

// ЗАПУСК ЧЕРЕЗ SUPABASE

async function initializeMarket() {
    const app = getElement("#app");
    const loginScreen = getElement("#loginScreen");

    if (app) app.hidden = true;
    if (loginScreen) loginScreen.style.display = "flex";

    if (registerForm) registerForm.hidden = true;
    if (loginForm) loginForm.hidden = false;

    await restoreSession();

    if (!currentUser) {
        if (app) app.hidden = true;
        if (loginScreen) loginScreen.style.display = "flex";
        return;
    }

    if (app) app.hidden = false;
    if (loginScreen) loginScreen.style.display = "none";

    updateBalance();
    renderProducts();
    renderCart();
    renderHistory();
    renderNotifications();
    await updateAdminPanel();
    showPage("home");
    applyUserDesign();
    playBirthdayMusic();
}
initializeMarket();

// ==========================================
// КОНЕЦ STARSMARKET
// ==========================================


// =====================================
// УПРАВЛЕНИЕ ПАРОЛЯМИ УЧАСТНИКОВ
// =====================================


async function changeUserPassword(userId) {
    if (!isAdmin()) {
        alert("Нет доступа!");
        return;
    }

    const user = getRegisteredUsers().find(
        u => u.id === userId
    );

    if (!user) {
        alert("Участник не найден в Supabase!");
        return;
    }

    const newPassword = prompt(
        "Введите новый пароль для участника " + user.name
    );

    if (newPassword === null) return;

    if (newPassword.length < 6) {
        alert("Пароль должен содержать минимум 6 символов!");
        return;
    }

    const { data, error } = await supabaseClient.functions.invoke(
        "bright-action",
        {
            body: {
                targetUserId: userId,
                newPassword: newPassword
            }
        }
    );

    if (error) {
        console.error("Ошибка смены пароля:", error);
        alert("Не удалось изменить пароль: " + error.message);
        return;
    }

    if (!data || !data.success) {
        alert(data?.error || "Не удалось изменить пароль!");
        return;
    }

    alert("Пароль участника успешно изменён!");
}



// КНОПКА ИЗМЕНЕНИЯ ПАРОЛЯ
// ВСТАВЛЯЕТСЯ В КАРТОЧКИ УЧАСТНИКОВ

const oldRenderAdminUsers = renderAdminUsers;

renderAdminUsers = function() {
    if (!isAdmin()) return;

    oldRenderAdminUsers();

    const container = getElement("#adminUsers");
    if (!container) return;

    getRegisteredUsers().forEach(user => {
        const card = [...container.children].find(item =>
            item.textContent.includes(user.name)
        );

        if (!card) return;

        const button = document.createElement("button");

        button.textContent = "🔑 Изменить пароль";

        button.addEventListener("click", () => {
            changeUserPassword(user.id);
        });

        card.appendChild(button);
    });
};


// =====================================
// ПЕРЕКЛЮЧЕНИЕ СВЕТЛОЙ И ТЁМНОЙ ТЕМЫ
// =====================================

function applyTheme(theme) {
    const isLight = theme === "light";

    document.body.classList.toggle("light-theme", isLight);

    const button = document.getElementById("themeToggle");

    if (button) {
        button.textContent = isLight
            ? "🌙 Тёмная тема"
            : "☀️ Светлая тема";
    }

    localStorage.setItem("starsMarketTheme", theme);
}


// ПЕРЕКЛЮЧЕНИЕ ПО НАЖАТИЮ

document.getElementById("themeToggle")?.addEventListener("click", () => {
    const isLight = document.body.classList.contains("light-theme");

    applyTheme(isLight ? "dark" : "light");
});


// ВОССТАНОВЛЕНИЕ ТЕМЫ ПОСЛЕ ОБНОВЛЕНИЯ

const savedTheme = localStorage.getItem("starsMarketTheme") || "dark";

applyTheme(savedTheme);
function applyUserDesign() {
    document.body.classList.remove("iljas-theme");

    if (
        currentUser &&
        currentUser.name.trim().toLowerCase() === "iljas"
    ) {
        document.body.classList.add("iljas-theme");
    }
}


// =====================================
// ДОБАВЛЕННАЯ МУЗЫКА ДЛЯ АККАУНТА ILJAS
// =====================================

// Эта функция заменяет поведение старой playBirthdayMusic(),
// не удаляя и не изменяя её исходный код.

function playBirthdayMusic() {
    if(!currentUser) return;

    const lobbyMusic=getElement("#iljasLobbyMusic");
    const birthdayMusic=getElement("#birthdaySound");

    const isIljas=currentUser.name.trim().toLowerCase()==="iljas";
    const isBirthday=getBirthdayDiscount(currentUser)>0;

    // Сначала останавливаем музыку, которая не должна играть.
    if(lobbyMusic) {
        lobbyMusic.pause();
        lobbyMusic.currentTime=0;
    }

    if(birthdayMusic) {
        birthdayMusic.pause();
        birthdayMusic.currentTime=0;
    }

    let musicToPlay=null;

    // Аккаунт ILjas: обычная музыка в лобби.
    if(isIljas&&!isBirthday) {
        musicToPlay=lobbyMusic;
    }

    // В день рождения ILjas играет DENR.mp3.
    else if(isIljas&&isBirthday) {
        musicToPlay=birthdayMusic;
    }

    // У остальных пользователей музыка только в день рождения.
    else if(isBirthday) {
        musicToPlay=birthdayMusic;
    }

    if(!musicToPlay) return;

    musicToPlay.play().catch(error=>{
        console.warn(
            "Браузер не разрешил автоматическое воспроизведение музыки:",
            error
        );
    });
}


// Остановка обеих музыкальных дорожек при выходе из аккаунта.

function stopBirthdayMusic() {
    const lobbyMusic=getElement("#iljasLobbyMusic");
    const birthdayMusic=getElement("#birthdaySound");

    if(lobbyMusic) {
        lobbyMusic.pause();
        lobbyMusic.currentTime=0;
    }

    if(birthdayMusic) {
        birthdayMusic.pause();
        birthdayMusic.currentTime=0;
    }
}
