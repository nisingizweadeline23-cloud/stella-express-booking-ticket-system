
// =====================================
// 1. FAQ ACCORDION
// =====================================

document.querySelectorAll(".faq-question").forEach(button => {
    button.addEventListener("click", () => {
        const faqItem = button.parentElement;

        faqItem.classList.toggle("open");
    });
});


// =====================================
// 2. SEARCH HELP TOPICS AND FAQS
// =====================================

const helpSearch = document.getElementById("helpSearch");

if (helpSearch) {
    helpSearch.addEventListener("input", function () {
        const searchText = this.value.toLowerCase();

        document.querySelectorAll(".faq-item, .topic").forEach(item => {
            const content = item.textContent.toLowerCase();

            item.style.display = content.includes(searchText)
                ? ""
                : "none";
        });
    });
}


// =====================================
// 3. SUBMIT COMPLAINT
// =====================================

const complaintForm = document.getElementById("complaintForm");

if (complaintForm) {
    complaintForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const complaint = {
            id: "STH-" + Date.now(),

            name: document.getElementById("customerName").value.trim(),

            email: document.getElementById("customerEmail").value.trim(),

            bookingId: document.getElementById("bookingId").value.trim(),

            category: document.getElementById("complaintCategory").value,

            message: document.getElementById("complaintMessage").value.trim(),

            status: "Pending",

            date: new Date().toLocaleString()
        };

        if (
            !complaint.name ||
            !complaint.email ||
            !complaint.category ||
            !complaint.message
        ) {
            alert("Please complete all required fields.");
            return;
        }

        // Get existing complaints
        const complaints =
            JSON.parse(localStorage.getItem("stellaComplaints")) || [];

        // Add new complaint
        complaints.push(complaint);

        // Save complaints in browser
        localStorage.setItem(
            "stellaComplaints",
            JSON.stringify(complaints)
        );

        // Display confirmation
        const result = document.getElementById("complaintResult");

        result.textContent =
            "Your complaint has been submitted successfully. " +
            "Complaint ID: " + complaint.id +
            ". Status: Pending. Please save your complaint ID.";

        result.style.color = "green";

        complaintForm.reset();
    });
}


// =====================================
// 4. TRACK COMPLAINT
// =====================================

const trackButton = document.getElementById("trackButton");

if (trackButton) {
    trackButton.addEventListener("click", function () {

        const trackingId =
            document.getElementById("trackingId").value.trim();

        const complaints =
            JSON.parse(localStorage.getItem("stellaComplaints")) || [];

        const complaint = complaints.find(item =>
            item.id.toLowerCase() === trackingId.toLowerCase()
        );

        const result = document.getElementById("trackingResult");

        if (!trackingId) {
            result.textContent = "Please enter your complaint ID.";
            result.style.color = "red";
            return;
        }

        if (!complaint) {
            result.textContent =
                "Complaint not found. Please check your complaint ID.";

            result.style.color = "red";
            return;
        }

        result.textContent =
            "Complaint ID: " + complaint.id +
            " | Category: " + complaint.category +
            " | Date: " + complaint.date +
            " | Status: " + complaint.status;

        result.style.color = "green";
    });
}
