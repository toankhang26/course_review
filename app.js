// ===== PLACEHOLDER COURSES (Admin-managed) =====
const COURSES = [
    {
        id: 1,
        name: "Toán - Tư duy mở",
        instructor: "Nguyễn Đăng Ái",
        category: "Toán",
        description: "Khóa học Toán của Tư duy mở, giúp học sinh phát triển tư duy logic và giải quyết vấn đề thông qua các phương pháp sáng tạo."
    },
    {
        id: 2,
        name: "Toán - VTED",
        instructor: "Nguyễn Thành Nam",
        category: "Toán",
        description: "Khóa học Toán trên nền tảng VTED, cung cấp kiến thức nền tảng và nâng cao với hệ thống bài giảng và bài tập phong phú."
    },
    {
        id: 3,
        name: "Vật Lý",
        instructor: "Chu Văn Biên",
        category: "Vật Lý",
        description: "Khóa học Vật Lý của thầy Chu Văn Biên, nổi tiếng với phương pháp giảng dạy dễ hiểu và hệ thống bài tập chất lượng cao."
    }
];

// ===== STATE =====
let currentCourseId = null;
let selectedRating = 0;
let activeCategory = "all";
let searchQuery = "";

// ===== DOM =====
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const coursesGrid = $("#coursesGrid");
const filterBar = $("#filterBar");
const searchInput = $("#searchInput");
const modalOverlay = $("#modalOverlay");
const modalClose = $("#modalClose");
const reviewForm = $("#reviewForm");
const starPicker = $("#starPicker");
const noResults = $("#noResults");
const toast = $("#toast");
const toastMsg = $("#toastMsg");

// ===== INIT =====
document.addEventListener("DOMContentLoaded", () => {
    renderFilterButtons();
    renderCourses();
    updateStats();
    bindEvents();
});

// ===== REVIEWS (localStorage) =====
function getReviews(courseId) {
    try {
        return JSON.parse(localStorage.getItem(`reviews_${courseId}`)) || [];
    } catch {
        return [];
    }
}

function saveReview(courseId, review) {
    const reviews = getReviews(courseId);
    reviews.unshift(review);
    localStorage.setItem(`reviews_${courseId}`, JSON.stringify(reviews));
}

function getAllReviewsCount() {
    let count = 0;
    COURSES.forEach(c => {
        count += getReviews(c.id).length;
    });
    return count;
}

function getOverallAvg() {
    let total = 0;
    let count = 0;
    COURSES.forEach(c => {
        const reviews = getReviews(c.id);
        reviews.forEach(r => {
            total += r.rating;
            count++;
        });
    });
    return count > 0 ? (total / count).toFixed(1) : "—";
}

function getCourseAvg(courseId) {
    const reviews = getReviews(courseId);
    if (reviews.length === 0) return 0;
    const total = reviews.reduce((s, r) => s + r.rating, 0);
    return total / reviews.length;
}

// ===== RENDER STARS =====
function renderStars(rating, maxStars = 5) {
    let html = "";
    const full = Math.round(rating);
    for (let i = 1; i <= maxStars; i++) {
        html += `<span class="${i <= full ? '' : 'empty'}">★</span>`;
    }
    return html;
}

// ===== RENDER FILTER BUTTONS =====
function renderFilterButtons() {
    const categories = [...new Set(COURSES.map(c => c.category))];
    categories.forEach(cat => {
        const btn = document.createElement("button");
        btn.className = "filter-btn";
        btn.dataset.category = cat;
        btn.textContent = cat;
        filterBar.appendChild(btn);
    });
}

// ===== RENDER COURSES =====
function renderCourses() {
    const filtered = COURSES.filter(c => {
        const matchCategory = activeCategory === "all" || c.category === activeCategory;
        const q = searchQuery.toLowerCase();
        const matchSearch = !q ||
            c.name.toLowerCase().includes(q) ||
            c.instructor.toLowerCase().includes(q) ||
            c.category.toLowerCase().includes(q);
        return matchCategory && matchSearch;
    });

    if (filtered.length === 0) {
        coursesGrid.innerHTML = "";
        noResults.style.display = "block";
        return;
    }

    noResults.style.display = "none";
    coursesGrid.innerHTML = filtered.map(course => {
        const reviews = getReviews(course.id);
        const avg = getCourseAvg(course.id);
        return `
            <div class="course-card" data-id="${course.id}">
                <span class="course-card-category">${course.category}</span>
                <h3 class="course-card-title">${course.name}</h3>
                <p class="course-card-instructor">👤 ${course.instructor}</p>
                <p class="course-card-desc">${course.description}</p>
                <div class="course-card-footer">
                    <div class="course-card-stars">${renderStars(avg)}</div>
                    <span class="course-card-reviews">${reviews.length} đánh giá</span>
                </div>
            </div>
        `;
    }).join("");
}

// ===== UPDATE STATS =====
function updateStats() {
    $("#statCourses").textContent = COURSES.length;
    $("#statReviews").textContent = getAllReviewsCount();
    $("#statAvg").textContent = getOverallAvg();
}

// ===== MODAL =====
function openModal(courseId) {
    const course = COURSES.find(c => c.id === courseId);
    if (!course) return;

    currentCourseId = courseId;
    selectedRating = 0;
    updateStarPicker();

    // Fill header
    $("#modalCategory").textContent = course.category;
    $("#modalTitle").textContent = course.name;
    $("#modalInstructor").textContent = `👤 ${course.instructor}`;
    $("#modalDesc").textContent = course.description;

    // Rating summary
    const reviews = getReviews(courseId);
    const avg = getCourseAvg(courseId);
    if (reviews.length > 0) {
        $("#modalRatingSummary").innerHTML = `${renderStars(avg)} ${avg.toFixed(1)} (${reviews.length})`;
    } else {
        $("#modalRatingSummary").textContent = "Chưa có đánh giá";
    }

    renderReviews(courseId);

    // Reset form
    reviewForm.reset();

    // Show modal
    modalOverlay.classList.add("open");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    modalOverlay.classList.remove("open");
    document.body.style.overflow = "";
    currentCourseId = null;
}

// ===== RENDER REVIEWS =====
function renderReviews(courseId) {
    const reviews = getReviews(courseId);
    const reviewsList = $("#reviewsList");
    const noReviews = $("#noReviews");

    $("#reviewCount").textContent = reviews.length;

    if (reviews.length === 0) {
        reviewsList.innerHTML = "";
        noReviews.style.display = "block";
        return;
    }

    noReviews.style.display = "none";
    reviewsList.innerHTML = reviews.map(r => `
        <div class="review-item">
            <div class="review-item-header">
                <span class="review-author">${escapeHtml(r.author)}</span>
                <span class="review-date">${r.date}</span>
            </div>
            <div class="review-stars">${renderStars(r.rating)}</div>
            <p class="review-content">${escapeHtml(r.content)}</p>
        </div>
    `).join("");
}

// ===== STAR PICKER =====
function updateStarPicker() {
    $$(".star-btn").forEach(btn => {
        const rating = parseInt(btn.dataset.rating);
        btn.classList.toggle("active", rating <= selectedRating);
    });
}

// ===== TOAST =====
function showToast(msg) {
    toastMsg.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2500);
}

// ===== ESCAPE HTML =====
function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

// ===== FORMAT DATE =====
function formatDate(date) {
    return date.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}

// ===== BIND EVENTS =====
function bindEvents() {
    // Course card click
    coursesGrid.addEventListener("click", (e) => {
        const card = e.target.closest(".course-card");
        if (card) {
            openModal(parseInt(card.dataset.id));
        }
    });

    // Filter buttons
    filterBar.addEventListener("click", (e) => {
        const btn = e.target.closest(".filter-btn");
        if (!btn) return;
        $$(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activeCategory = btn.dataset.category;
        renderCourses();
    });

    // Search
    searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value;
        renderCourses();
    });

    // Modal close
    modalClose.addEventListener("click", closeModal);
    modalOverlay.addEventListener("click", (e) => {
        if (e.target === modalOverlay) closeModal();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeModal();
    });

    // Star picker
    starPicker.addEventListener("click", (e) => {
        const btn = e.target.closest(".star-btn");
        if (btn) {
            selectedRating = parseInt(btn.dataset.rating);
            updateStarPicker();
        }
    });

    // Star picker hover
    starPicker.addEventListener("mouseover", (e) => {
        const btn = e.target.closest(".star-btn");
        if (btn) {
            const hoverRating = parseInt(btn.dataset.rating);
            $$(".star-btn").forEach(b => {
                b.classList.toggle("active", parseInt(b.dataset.rating) <= hoverRating);
            });
        }
    });

    starPicker.addEventListener("mouseleave", () => {
        updateStarPicker();
    });

    // Submit review
    reviewForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!currentCourseId) return;

        const author = $("#reviewAuthor").value.trim();
        const content = $("#reviewContent").value.trim();

        if (!author || !content) {
            showToast("Vui lòng điền đầy đủ thông tin!");
            return;
        }

        if (selectedRating === 0) {
            showToast("Vui lòng chọn số sao đánh giá!");
            return;
        }

        const review = {
            author,
            rating: selectedRating,
            content,
            date: formatDate(new Date())
        };

        saveReview(currentCourseId, review);
        renderReviews(currentCourseId);
        updateStats();
        renderCourses();

        // Update modal rating summary
        const reviews = getReviews(currentCourseId);
        const avg = getCourseAvg(currentCourseId);
        $("#modalRatingSummary").innerHTML = `${renderStars(avg)} ${avg.toFixed(1)} (${reviews.length})`;

        // Reset form
        reviewForm.reset();
        selectedRating = 0;
        updateStarPicker();

        showToast("Đánh giá đã được gửi thành công! 🎉");
    });
}
