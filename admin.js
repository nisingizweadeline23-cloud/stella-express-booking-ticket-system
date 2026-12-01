
(() => {
    "use strict";

    // STORAGE
    const BUS_KEY = "stellaBuses";
    const BOOKING_KEY = "stellaBookings";
    const PASSWORD_KEY = "stellaAdminPassword";

    let buses = JSON.parse(localStorage.getItem(BUS_KEY) || "[]");
    let bookings = JSON.parse(localStorage.getItem(BOOKING_KEY) || "[]");

    // Always read the newest data (customers may book from another tab)
    function load() {
        buses = JSON.parse(localStorage.getItem(BUS_KEY) || "[]");
        bookings = JSON.parse(localStorage.getItem(BOOKING_KEY) || "[]");
    }

    function saveBuses() {
        localStorage.setItem(BUS_KEY, JSON.stringify(buses));
    }

    function saveBookings() {
        localStorage.setItem(BOOKING_KEY, JSON.stringify(bookings));
    }

    function money(amount) {
        return Number(amount || 0).toLocaleString("en-US") + " RWF";
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    // LOGIN
    const loginScreen = document.getElementById("loginScreen");
    const dashboard = document.getElementById("dashboard");
    const loginForm = document.getElementById("loginForm");
    const loginError = document.getElementById("loginError");

    loginForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const enteredPassword =
            document.getElementById("adminPassword").value;

        const savedPassword =
            localStorage.getItem(PASSWORD_KEY) || "123";

        if (enteredPassword === savedPassword) {
            loginScreen.hidden = true;
            dashboard.hidden = false;
            loginError.textContent = "";
            loginForm.reset();
            renderAll();
        } else {
            loginError.textContent =
                "Incorrect password. Please try again.";
        }
    });

    // LOGOUT
    document.getElementById("logoutButton").addEventListener("click", () => {
        dashboard.hidden = true;
        loginScreen.hidden = false;
        loginForm.reset();
    });

    // NAVIGATION
    document.querySelectorAll(".nav-btn").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll(".nav-btn").forEach(btn =>
                btn.classList.remove("active")
            );

            button.classList.add("active");

            document.querySelectorAll(".content-section").forEach(section => {
                section.hidden = true;
            });

            document.getElementById(button.dataset.section).hidden = false;
            renderAll();
        });
    });

    // ADD / EDIT BUS
    const busForm = document.getElementById("busForm");

    busForm.addEventListener("submit", function(event) {
        event.preventDefault();
        load();

        const id = document.getElementById("busId").value;
        const departure = document.getElementById("departure").value;
        const destination = document.getElementById("destination").value;

        if (departure === destination) {
            alert("Departure and destination cannot be the same.");
            return;
        }

        const capacity = Number(
            document.getElementById("busCapacity").value
        );

        const oldBus = buses.find(bus => bus.id === id);

        const bookedSeats = oldBus
            ? oldBus.capacity - oldBus.available
            : 0;

        if (capacity < bookedSeats) {
            alert("Total seats cannot be less than seats already booked.");
            return;
        }

        const busData = {
            id: id || "BUS" + Date.now(),
            name: document.getElementById("busName").value.trim(),
            departure,
            destination,
            time: document.getElementById("travelTime").value,
            date: document.getElementById("busDate").value,
            price: Number(document.getElementById("busPrice").value),
            capacity,
            available: capacity - bookedSeats
        };

        if (!busData.name || busData.price <= 0 || capacity <= 0) {
            alert("Please enter valid bus information.");
            return;
        }

        if (oldBus) {
            buses = buses.map(bus =>
                bus.id === id ? busData : bus
            );
            alert("Bus updated successfully.");
        } else {
            buses.push(busData);
            alert("Bus added successfully.");
        }

        saveBuses();
        busForm.reset();
        resetBusForm();
        renderAll();
    });

    function resetBusForm() {
        document.getElementById("busId").value = "";
        document.getElementById("busFormTitle").textContent = "Add New Bus";
        document.getElementById("saveBusButton").textContent = "Add Bus";
        document.getElementById("cancelEditButton").hidden = true;
    }

    document.getElementById("cancelEditButton").addEventListener("click", () => {
        busForm.reset();
        resetBusForm();
    });

    // EDIT BUS
    window.editBus = function(id) {
        load();
        const bus = buses.find(item => item.id === id);
        if (!bus) return;

        document.getElementById("busId").value = bus.id;
        document.getElementById("busName").value = bus.name;
        document.getElementById("departure").value = bus.departure;
        document.getElementById("destination").value = bus.destination;
        document.getElementById("travelTime").value = bus.time;
        document.getElementById("busDate").value = bus.date;
        document.getElementById("busPrice").value = bus.price;
        document.getElementById("busCapacity").value = bus.capacity;

        document.getElementById("busFormTitle").textContent = "Edit Bus";
        document.getElementById("saveBusButton").textContent = "Update Bus";
        document.getElementById("cancelEditButton").hidden = false;

        document.getElementById("buses").scrollIntoView({
            behavior: "smooth"
        });
    };

    // DELETE BUS
    window.deleteBus = function(id) {
        load();
        const hasActiveBookings = bookings.some(booking =>
            booking.busId === id && booking.status !== "Cancelled"
        );

        if (hasActiveBookings) {
            alert("This bus has active bookings. Cancel those bookings first.");
            return;
        }

        if (!confirm("Are you sure you want to delete this bus?")) return;

        buses = buses.filter(bus => bus.id !== id);
        saveBuses();
        renderAll();
    };

    // BOOKING / PAYMENT MANAGEMENT
    window.markPaid = function(id) {
        load();
        const booking = bookings.find(item => item.id === id);
        if (!booking || booking.status === "Cancelled") return;

        booking.paymentStatus = "Paid";
        saveBookings();
        renderAll();
    };

    window.cancelBooking = function(id) {
        load();
        const booking = bookings.find(item => item.id === id);
        if (!booking || booking.status === "Cancelled") return;

        if (!confirm("Cancel this booking and release its seats?")) return;

        const bus = buses.find(item => item.id === booking.busId);

        if (bus) {
            bus.available = Math.min(
                bus.capacity,
                bus.available + Number(booking.seats || 1)
            );
        }

        booking.status = "Cancelled";
        booking.paymentStatus = "Cancelled";

        saveBuses();
        saveBookings();
        renderAll();
    };

    // DASHBOARD OVERVIEW
    function renderOverview() {
        document.getElementById("totalBuses").textContent = buses.length;

        document.getElementById("totalBookings").textContent =
            bookings.filter(b => b.status !== "Cancelled").length;

        document.getElementById("availableSeats").textContent =
            buses.reduce((total, bus) => total + Number(bus.available || 0), 0);

        document.getElementById("paidBookings").textContent =
            bookings.filter(b =>
                b.paymentStatus === "Paid" && b.status !== "Cancelled"
            ).length;

        const recent = document.getElementById("recentBookings");

        const latestBookings = [...bookings].reverse().slice(0, 5);

        recent.innerHTML = latestBookings.length
            ? latestBookings.map(booking => `
                <tr>
                    <td>${escapeHTML(booking.customerName || booking.name || "Customer")}</td>
                    <td>${escapeHTML(booking.departure || "")}
                        - ${escapeHTML(booking.destination || "")}</td>
                    <td>${escapeHTML(booking.date || "")}</td>
                    <td>${escapeHTML(booking.status || "Confirmed")}</td>
                </tr>
            `).join("")
            : `<tr><td colspan="4">No bookings available.</td></tr>`;
    }

    // BUS TABLE
    function renderBuses() {
        const table = document.getElementById("busTable");

        table.innerHTML = buses.length
            ? buses.map(bus => `
                <tr>
                    <td>${escapeHTML(bus.name)}</td>
                    <td>${escapeHTML(bus.departure)} - ${escapeHTML(bus.destination)}</td>
                    <td>${escapeHTML(bus.date)}</td>
                    <td>${escapeHTML(bus.time)}</td>
                    <td>${money(bus.price)}</td>
                    <td>${Number(bus.available)} / ${Number(bus.capacity)}</td>
                    <td>
                        <button class="action-btn edit-btn"
                            onclick="editBus('${escapeHTML(bus.id)}')">
                            Edit
                        </button>
                        <button class="action-btn delete-btn"
                            onclick="deleteBus('${escapeHTML(bus.id)}')">
                            Delete
                        </button>
                    </td>
                </tr>
            `).join("")
            : `<tr><td colspan="7">No buses added yet.</td></tr>`;
    }

    // BOOKINGS TABLE
    function renderBookings() {
        const table = document.getElementById("bookingTable");

        table.innerHTML = bookings.length
            ? [...bookings].reverse().map(booking => {
                const customer = booking.customerName || booking.name || "Customer";
                const phone = booking.phone || booking.telephone || "-";
                const route = booking.departure && booking.destination
                    ? booking.departure + " - " + booking.destination
                    : "Unknown route";

                const payment = booking.paymentStatus || "Pending";
                const status = booking.status || "Confirmed";
                const seats = Number(booking.seats || 1);

                return `
                    <tr>
                        <td>${escapeHTML(customer)}</td>
                        <td>${escapeHTML(phone)}</td>
                        <td>${escapeHTML(route)}</td>
                        <td>${escapeHTML(booking.date || "")}</td>
                        <td>${seats}</td>
                        <td>${money(booking.total || booking.price || 0)}</td>
                        <td>
                            <span class="status ${payment.toLowerCase()}">
                                ${escapeHTML(payment)}
                            </span>
                        </td>
                        <td>
                            ${status !== "Cancelled" && payment !== "Paid"
                                ? `<button class="action-btn paid-btn"
                                    onclick="markPaid('${escapeHTML(booking.id)}')">
                                    Mark Paid
                                   </button>`
                                : ""}
                            ${status !== "Cancelled"
                                ? `<button class="action-btn reject-btn"
                                    onclick="cancelBooking('${escapeHTML(booking.id)}')">
                                    Cancel
                                   </button>`
                                : "Cancelled"}
                        </td>
                    </tr>
                `;
            }).join("")
            : `<tr><td colspan="8">No bookings available.</td></tr>`;
    }

    function renderAll() {
        load();
        renderOverview();
        renderBuses();
        renderBookings();
    }

    // CHANGE PASSWORD
    const passwordModal = document.getElementById("passwordModal");
    const passwordForm = document.getElementById("passwordForm");
    const passwordMessage = document.getElementById("passwordMessage");

    document.getElementById("changePasswordButton").addEventListener("click", () => {
        passwordForm.reset();
        passwordMessage.textContent = "";
        passwordModal.hidden = false;
    });

    document.getElementById("closePassword").addEventListener("click", () => {
        passwordModal.hidden = true;
    });

    passwordForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const current = document.getElementById("currentPassword").value;
        const newPassword = document.getElementById("newPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const savedPassword =
            localStorage.getItem(PASSWORD_KEY) || "123";

        if (current !== savedPassword) {
            passwordMessage.textContent = "Current password is incorrect.";
            passwordMessage.style.color = "red";
            return;
        }

        if (newPassword.length < 4) {
            passwordMessage.textContent =
                "New password must contain at least 4 characters.";
            passwordMessage.style.color = "red";
            return;
        }

        if (newPassword !== confirmPassword) {
            passwordMessage.textContent = "New passwords do not match.";
            passwordMessage.style.color = "red";
            return;
        }

        localStorage.setItem(PASSWORD_KEY, newPassword);

        passwordMessage.textContent = "Password changed successfully.";
        passwordMessage.style.color = "green";
        passwordForm.reset();
    });

    // Refresh automatically when a customer books in another tab
    window.addEventListener("storage", () => {
        if (!dashboard.hidden) renderAll();
    });

    // INITIAL DISPLAY
    renderAll();

})();
