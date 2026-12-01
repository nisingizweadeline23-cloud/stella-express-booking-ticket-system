"use strict";

// ==========================================
// STELLA EXPRESS BUS BOOKING SYSTEM
// Buses come from the Admin page (shared storage).
// ==========================================

const BUS_KEY = "stellaBuses";          // same key as admin.js
const BOOKING_KEY = "stellaBookings";   // same key as admin.js

let selectedBusId = null;

// ---------- storage ----------
function readList(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch (e) { return []; }
}
const getBuses = () => readList(BUS_KEY);
const getBookings = () => readList(BOOKING_KEY);
const saveBuses = list => localStorage.setItem(BUS_KEY, JSON.stringify(list));
const saveBookings = list => localStorage.setItem(BOOKING_KEY, JSON.stringify(list));

// ---------- helpers ----------
function formatMoney(amount) {
    return "RWF " + Number(amount).toLocaleString("en-US");
}

function notify(message) {
    const box = document.getElementById("notification");
    if (!box) { alert(message); return; }
    box.textContent = message;
    box.style.display = "block";
    setTimeout(() => { box.style.display = "none"; }, 4000);
}

function showPage(pageName) {
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
    const page = document.getElementById(pageName);
    if (!page) { console.error("Page not found:", pageName); return; }
    page.classList.add("active");
    if (pageName === "bookings") displayBookings();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function field(label, value) {
    const p = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = label + ": ";
    p.append(strong, document.createTextNode(value ?? ""));
    return p;
}

// ---------- search ----------
const searchForm = document.getElementById("searchForm");

if (searchForm) {
    searchForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const departure = document.getElementById("departure").value;
        const destination = document.getElementById("destination").value;
        const travelDate = document.getElementById("travelDate").value;

        if (!departure || !destination || !travelDate) {
            notify("Please select all travel information.");
            return;
        }
        if (departure === destination) {
            notify("Departure and destination must be different.");
            return;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (new Date(travelDate + "T00:00:00") < today) {
            notify("Please select a future travel date.");
            return;
        }

        // Only buses added by the admin, matching the search, with free seats
        const found = getBuses().filter(b =>
            b.departure === departure &&
            b.destination === destination &&
            b.date === travelDate &&
            Number(b.available) > 0
        );

        displayAvailableBuses(departure, destination, travelDate, found);
    });
}

function displayAvailableBuses(departure, destination, travelDate, found) {
    const results = document.getElementById("results");
    results.innerHTML = "";

    const heading = document.createElement("h2");
    heading.textContent = "Available Buses";

    const info = document.createElement("div");
    info.className = "route-info";
    info.append(
        field("Departure", departure),
        field("Destination", destination),
        field("Travel Date", travelDate)
    );
    results.append(heading, info);

    if (found.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-message";
        empty.innerHTML = "<h3>No Bus Available</h3>" +
            "<p>No bus with free seats for this route and date. " +
            "Try another date or contact Stella Express.</p>";
        results.appendChild(empty);
        return;
    }

    found.forEach(bus => {
        const card = document.createElement("div");
        card.className = "bus-card";

        const details = document.createElement("div");
        const name = document.createElement("h3");
        name.textContent = bus.name;
        const time = document.createElement("p");
        time.textContent = "Departure Time: " + bus.time;
        const seats = document.createElement("p");
        seats.textContent = "Available seats: " + bus.available;
        details.append(name, time, seats);

        const price = document.createElement("div");
        price.className = "bus-price";
        price.textContent = formatMoney(bus.price);

        const button = document.createElement("button");
        button.className = "primary-btn";
        button.textContent = "Select Bus";
        button.addEventListener("click", () => selectBus(bus.id));

        card.append(details, price, button);
        results.appendChild(card);
    });
}

// ---------- select bus ----------
function selectBus(busId) {
    const bus = getBuses().find(b => b.id === busId);
    if (!bus) { notify("This bus is no longer available."); return; }

    selectedBusId = busId;

    const seatInput = document.getElementById("seatCount");
    seatInput.max = bus.available;
    seatInput.value = 1;

    const box = document.getElementById("selectedBus");
    box.innerHTML = "";
    box.append(
        field("Bus", bus.name),
        field("From", bus.departure),
        field("To", bus.destination),
        field("Travel Date", bus.date),
        field("Departure Time", bus.time),
        field("Price per seat", formatMoney(bus.price)),
        field("Seats left", bus.available)
    );

    updateTotal();
    showPage("payment");
}

function updateTotal() {
    const bus = getBuses().find(b => b.id === selectedBusId);
    const seats = Number(document.getElementById("seatCount").value) || 0;
    document.getElementById("totalAmount").textContent =
        formatMoney(bus ? bus.price * seats : 0);
}

const seatCount = document.getElementById("seatCount");
if (seatCount) seatCount.addEventListener("input", updateTotal);

// ---------- payment placeholder ----------
const paymentMethod = document.getElementById("paymentMethod");
const paymentNumber = document.getElementById("paymentNumber");

if (paymentMethod && paymentNumber) {
    paymentMethod.addEventListener("change", function () {
        const v = paymentMethod.value;
        paymentNumber.placeholder =
            v === "MTN Mobile Money" ? "Enter MTN Mobile Money number" :
            v === "Airtel Money" ? "Enter Airtel Money number" :
            v ? "Enter payment reference" :
            "Enter payment phone or reference";
    });
}

// ---------- confirm booking (seats decrease here) ----------
const paymentForm = document.getElementById("paymentForm");

if (paymentForm) {
    paymentForm.addEventListener("submit", function (event) {
        event.preventDefault();

        if (!selectedBusId) {
            notify("Please search and select a bus first.");
            showPage("home");
            return;
        }

        const name = document.getElementById("passengerName").value.trim();
        const phone = document.getElementById("passengerPhone").value.trim();
        const email = document.getElementById("passengerEmail").value.trim();
        const method = document.getElementById("paymentMethod").value;
        const reference = document.getElementById("paymentNumber").value.trim();
        const seats = Number(document.getElementById("seatCount").value);

        if (!name || !phone || !method || !reference) {
            notify("Please complete all required information.");
            return;
        }
        if (!Number.isInteger(seats) || seats < 1) {
            notify("Please enter a valid number of seats.");
            return;
        }

        // Read the newest seat count, then reduce it
        const buses = getBuses();
        const bus = buses.find(b => b.id === selectedBusId);

        if (!bus) { notify("This bus is no longer available."); showPage("home"); return; }
        if (seats > Number(bus.available)) {
            notify("Only " + bus.available + " seat(s) left on this bus.");
            return;
        }

        bus.available = Number(bus.available) - seats;
        saveBuses(buses);

        const id = "STL" + Date.now();
        const bookings = getBookings();
        bookings.push({
            id: id,
            bookingId: id,
            busId: bus.id,
            busName: bus.name,
            departure: bus.departure,
            destination: bus.destination,
            date: bus.date,
            time: bus.time,
            seats: seats,
            price: bus.price,
            total: bus.price * seats,
            customerName: name,
            phone: phone,
            email: email,
            paymentMethod: method,
            paymentReference: reference,
            paymentStatus: "Pending",   // admin changes this to "Paid"
            status: "Confirmed",
            bookingDate: new Date().toLocaleString()
        });
        saveBookings(bookings);

        paymentForm.reset();
        selectedBusId = null;
        document.getElementById("selectedBus").innerHTML =
            "<p>No bus selected yet.</p>";
        document.getElementById("totalAmount").textContent = "RWF 0";

        notify("Booking created. Waiting for admin to confirm payment.");
        showPage("bookings");
    });
}

// ---------- my bookings ----------
function displayBookings() {
    const list = document.getElementById("bookingList");
    if (!list) return;

    const bookings = getBookings();
    list.innerHTML = "";

    if (bookings.length === 0) {
        list.innerHTML = '<div class="empty-message"><h3>No Bookings Yet</h3>' +
            "<p>Your bookings will appear here.</p></div>";
        return;
    }

    bookings.slice().reverse().forEach(b => {
        const ticket = document.createElement("div");
        ticket.className = "ticket";

        const heading = document.createElement("h3");
        heading.textContent = "STELLA EXPRESS - BUS TICKET";

        const details = document.createElement("div");
        details.append(
            field("Booking ID", b.bookingId || b.id),
            field("Passenger", b.customerName),
            field("Phone", b.phone),
            field("Departure", b.departure),
            field("Destination", b.destination),
            field("Travel Date", b.date),
            field("Bus", b.busName),
            field("Departure Time", b.time),
            field("Seats", b.seats),
            field("Total", formatMoney(b.total)),
            field("Payment Method", b.paymentMethod),
            field("Payment Status", b.paymentStatus),
            field("Booking Status", b.status)
        );

        const actions = document.createElement("div");
        actions.className = "ticket-actions";

        if (b.paymentStatus === "Paid" && b.status !== "Cancelled") {
            const print = document.createElement("button");
            print.className = "primary-btn";
            print.textContent = "Print Ticket";
            print.addEventListener("click", () => printTicket(ticket));

            const download = document.createElement("button");
            download.className = "secondary-btn";
            download.textContent = "Download Ticket";
            download.addEventListener("click", () => downloadTicket(b));

            actions.append(print, download);
        } else {
            const note = document.createElement("p");
            note.textContent = b.status === "Cancelled"
                ? "This booking was cancelled."
                : "Ticket can be printed after the admin confirms your payment.";
            actions.appendChild(note);
        }

        ticket.append(heading, details, actions);
        list.appendChild(ticket);
    });
}

function printTicket(ticket) {
    const w = window.open("", "_blank");
    if (!w) { notify("Allow pop-ups in your browser to print tickets."); return; }

    w.document.write(
        "<html><head><title>Stella Express Ticket</title>" +
        "<style>body{font-family:Arial,sans-serif;padding:30px;line-height:1.8}" +
        "h3{border-bottom:1px solid #999;padding-bottom:8px}</style></head><body>" +
        ticket.querySelector("h3").outerHTML +
        ticket.querySelector("div").innerHTML +
        "</body></html>"
    );
    w.document.close();
    w.focus();
    w.print();
}

function downloadTicket(b) {
    const text = [
        "STELLA EXPRESS - BUS TICKET",
        "================================",
        "Booking ID: " + (b.bookingId || b.id),
        "Passenger: " + b.customerName,
        "Phone: " + b.phone,
        "Departure: " + b.departure,
        "Destination: " + b.destination,
        "Travel Date: " + b.date,
        "Bus: " + b.busName,
        "Departure Time: " + b.time,
        "Seats: " + b.seats,
        "Total: " + formatMoney(b.total),
        "Payment Status: " + b.paymentStatus,
        "================================",
        "Thank you for travelling with Stella Express."
    ].join("\n");

    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "Stella-Express-" + (b.bookingId || b.id) + ".txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

// ---------- minimum travel date ----------
const dateInput = document.getElementById("travelDate");
if (dateInput) {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
        .toISOString().split("T")[0];
    dateInput.min = local;
    dateInput.value = local;
}
