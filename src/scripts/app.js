const propertyContainer = document.getElementById('property-container');

async function fetchProperties() {
    try {
        const response = await fetch('./data/properties.json');
        const properties = await response.json();
        displayProperties(properties);
    } catch (error) {
        console.error('Error fetching properties:', error);
    }
}

function displayProperties(properties) {
    if (!propertyContainer) return;
    propertyContainer.innerHTML = '';
    properties.forEach(property => {
        const propertyCard = new PropertyCard(property);
        propertyContainer.appendChild(propertyCard.render());
    });
}

// Check login status and fetch user info
async function getCurrentUser() {
    const token = localStorage.getItem('token');
    const cached = (() => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } })();
    if (!token) return cached; // allow showing cached username even if token missing
    try {
        const res = await fetch('http://localhost:5000/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
            const user = await res.json();
            localStorage.setItem('user', JSON.stringify(user));
            return user;
        }
        if (res.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            return null;
        }
        // fallback to cached on server error
        return cached;
    } catch (e) {
        return cached;
    }
}

// Update header nav to show Login (logged out) or Username + Logout + Dashboard (logged in)
async function updateAuthNav() {
    const nav = document.querySelector('.nav-links');
    if (!nav) return;

    // Remove any previous auth items we added
    const oldAuthItems = nav.querySelectorAll('.nav-auth');
    oldAuthItems.forEach(el => el.remove());

    const token = localStorage.getItem('token');
    const user = await getCurrentUser();

    if (!token && !user) {
        const liLogin = document.createElement('li');
        liLogin.className = 'nav-auth';
        const aLogin = document.createElement('a');
        aLogin.href = 'login.html';
        aLogin.textContent = 'Login';
        liLogin.appendChild(aLogin);
        nav.appendChild(liLogin);
        return;
    }

    // Dashboard link
    const liDash = document.createElement('li');
    liDash.className = 'nav-auth';
    const aDash = document.createElement('a');
    aDash.href = 'dashboard.html';
    aDash.textContent = 'Dashboard';
    liDash.appendChild(aDash);
    nav.appendChild(liDash);

    // Username item
    if (user && user.username) {
        const liUser = document.createElement('li');
        liUser.className = 'nav-auth';
        const userSpan = document.createElement('span');
        userSpan.textContent = `Hello, ${user.username}`;
        liUser.appendChild(userSpan);
        nav.appendChild(liUser);
    }

    // Logout item
    let logoutLink = document.getElementById('logoutBtn');
    if (!logoutLink) {
        const liLogout = document.createElement('li');
        liLogout.className = 'nav-auth';
        logoutLink = document.createElement('a');
        logoutLink.href = '#';
        logoutLink.id = 'logoutBtn';
        logoutLink.textContent = 'Logout';
        liLogout.appendChild(logoutLink);
        nav.appendChild(liLogout);
    }
    logoutLink.onclick = function (e) {
        e.preventDefault();
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (location.pathname.endsWith('dashboard.html')) {
            window.location.href = 'login.html';
        } else {
            window.location.reload();
        }
    };
}

// Simple booking modal UI
function openBookingModal(propertyId) {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <h3 style="margin-bottom:12px;">Book Viewing</h3>
        <form id="bookingForm" class="contact-form" style="max-width:none;margin:0;box-shadow:none;padding:0;gap:12px;">
            <input type="tel" name="contactNumber" placeholder="Contact Number" required />
            <input type="date" name="preferredDate" placeholder="Preferred Date (optional)" />
            <textarea name="message" rows="3" placeholder="Message for the owner (optional)"></textarea>
            <div style="display:flex;gap:8px;justify-content:flex-end;">
                <button type="button" id="cancelBookingBtn" style="background:#6b7280;">Cancel</button>
                <button type="submit">Submit Booking</button>
            </div>
        </form>
    `;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    function close() {
        overlay.remove();
    }
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    modal.querySelector('#cancelBookingBtn').addEventListener('click', close);

    modal.querySelector('#bookingForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const contactNumber = (fd.get('contactNumber') || '').toString().trim();
        const preferredDate = (fd.get('preferredDate') || '').toString().trim();
        const message = (fd.get('message') || '').toString().trim();
        if (!contactNumber || contactNumber.length < 6) {
            alert('Please enter a valid contact number.');
            return;
        }
        try {
            const res = await fetch('http://localhost:5000/api/bookings', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ propertyId, contactNumber, message, preferredDate })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                alert('Booking submitted! We will contact you soon.');
                close();
                // If dashboard has a loader, refresh bookings
                if (typeof window.loadMyBookings === 'function') {
                    window.loadMyBookings();
                }
            } else {
                alert(data.error || 'Booking failed.');
            }
        } catch (err) {
            alert('Booking failed.');
        }
    });
}

// Book a property (global)
window.bookProperty = function(propertyId) {
    openBookingModal(propertyId);
}

document.addEventListener('DOMContentLoaded', () => {
    fetchProperties();
    updateAuthNav();
});