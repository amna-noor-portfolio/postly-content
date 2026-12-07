
/* ==========================================
   POSTLY — THE ART OF DISCOVERY
   API + ASYNC/AWAIT + GSAP
========================================== */


/* 1. API CONFIGURATION */

const API_URL = "https://jsonplaceholder.typicode.com";


/* 2. DOM ELEMENTS */

const postsGrid = document.getElementById("postsGrid");

const loadingState = document.getElementById("loadingState");

const errorState = document.getElementById("errorState");

const errorMessage = document.getElementById("errorMessage");

const retryBtn = document.getElementById("retryBtn");

const postCount = document.getElementById("postCount");

const searchInput = document.getElementById("searchInput");

const clearSearchBtn = document.getElementById("clearSearchBtn");

const emptyState = document.getElementById("emptyState");

const loadMoreWrap = document.getElementById("loadMoreWrap");

const loadMoreBtn = document.getElementById("loadMoreBtn");

const visibleCount = document.getElementById("visibleCount");


/* COMMENTS ELEMENTS */

const commentsModal = document.getElementById("commentsModal");

const commentsDrawer = document.querySelector(".comments-drawer");

const selectedPost = document.getElementById("selectedPost");

const commentsList = document.getElementById("commentsList");

const commentsLoading = document.getElementById("commentsLoading");

const commentsError = document.getElementById("commentsError");

const commentsErrorMessage = document.getElementById("commentsErrorMessage");

const commentCount = document.getElementById("commentCount");

const closeModalBtn = document.getElementById("closeModal");

const retryCommentsBtn = document.getElementById("retryCommentsBtn");


/* NAVIGATION ELEMENTS */

const menuBtn = document.getElementById("menuBtn");

const navLinks = document.getElementById("navLinks");


/* 3. APPLICATION STATE */

const state = {

    posts: [],

    filteredPosts: [],

    visibleCount: 9,
cardAnimations: [],
    selectedPostId: null,

    postsController: null,

    commentsController: null,

    commentsRequestId: 0,

    cardsTween: null,

    lastFocusedElement: null

};
let lenis = null;

function initializeSmoothScroll() {

    if (
        typeof Lenis === "undefined" ||
        typeof gsap === "undefined" ||
        !window.ScrollTrigger ||
        prefersReducedMotion.matches
    ) {
        return;
    }

    gsap.registerPlugin(ScrollTrigger);

    lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        anchors: true
    });

    lenis.on("scroll", ScrollTrigger.update);

    gsap.ticker.add((time) => {
        lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);
}

const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);


/* 4. HELPER FUNCTIONS */

// Format numbers: 01, 02, 03.

function formatNumber(number) {

    return String(number).padStart(2, "0");

}


// Safely create HTML elements.

function createElement(tag, className = "", text = "") {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text) {
        element.textContent = text;
    }

    return element;

}


// Friendly error messages.

function getErrorMessage(error) {

    if (error.name === "AbortError") {
        return "This request was cancelled.";
    }

    if (error.message.startsWith("Server error:")) {
        return error.message + " Please try again.";
    }

    if (error instanceof SyntaxError) {
        return "The server returned unreadable data. Please retry.";
    }

    return "We couldn't connect to the server. Check your internet connection and try again.";

}


/* ==========================================
   5. FETCH HELPER
========================================== */

async function fetchData(url, signal) {

    const response = await fetch(url, {
        signal: signal
    });


    // fetch() does not automatically reject
    // HTTP errors such as 404 or 500.

    if (!response.ok) {

        throw new Error(
            `Server error: ${response.status} ${response.statusText}`
        );

    }


    const data = await response.json();

    return data;

}


/* ==========================================
   6. FETCH ALL POSTS
========================================== */

async function loadPosts() {


    // Cancel previous request if necessary.

    if (state.postsController) {

        state.postsController.abort();

    }


    const controller = new AbortController();

    state.postsController = controller;


    // Show loading state.

    loadingState.hidden = false;

    errorState.hidden = true;

    postsGrid.hidden = true;

    emptyState.hidden = true;

    loadMoreWrap.hidden = true;

    loadMoreBtn.disabled = true;


    try {


        // Fetch all 100 posts.

        const posts = await fetchData(

            `${API_URL}/posts`,

            controller.signal

        );


        if (controller.signal.aborted) return;


        if (!Array.isArray(posts)) {

            throw new Error("Invalid posts data received.");

        }


        // Store posts.

        state.posts = posts;

        state.visibleCount = 9;


        // Hide spinner.

        loadingState.hidden = true;


        // Display posts.

        renderPosts();


        // Update navigation count if available.

        if (posts.length) {

            postCount.textContent = formatNumber(posts.length);

        }


    } catch (error) {


        if (error.name === "AbortError") return;


        loadingState.hidden = true;

        postsGrid.hidden = true;

        errorState.hidden = false;

        emptyState.hidden = true;

        loadMoreWrap.hidden = true;


        errorMessage.textContent = getErrorMessage(error);

        postCount.textContent = "00";


    } finally {


        if (state.postsController === controller) {

            state.postsController = null;

        }

    }

}


/* ==========================================
   7. RENDER POSTS
========================================== */

function renderPosts() {


    const searchTerm = searchInput.value
        .toLowerCase()
        .trim();


    // Search by title or body.

    const filteredPosts = state.posts.filter(post => {

        return (

            post.title.toLowerCase().includes(searchTerm) ||

            post.body.toLowerCase().includes(searchTerm)

        );

    });


    state.filteredPosts = filteredPosts;


    // Show only the required number of posts.

    const visiblePosts = filteredPosts.slice(

        0,

        state.visibleCount

    );


    // Clear old cards.

    postsGrid.replaceChildren();


    // Update results counter.

    postCount.textContent = formatNumber(filteredPosts.length);


    // Handle empty results.

    postsGrid.hidden = visiblePosts.length === 0;

    emptyState.hidden = filteredPosts.length !== 0;


    // Update Load More information.

    visibleCount.textContent =

        `Showing ${visiblePosts.length} of ${filteredPosts.length} stories`;


    loadMoreWrap.hidden = (

        filteredPosts.length === 0 ||

        visiblePosts.length >= filteredPosts.length

    );


    loadMoreBtn.disabled = false;


    // Create every visible post card.

    visiblePosts.forEach((post, index) => {


        const card = createElement(

            "article",

            "post-card"

        );


        // Give the first card a special layout.

        if (index === 0) {

            card.classList.add("featured");

        }


        // TOP AREA.

        const cardTop = createElement(

            "div",

            "post-card-top"

        );


        const number = createElement(

            "span",

            "post-number",

            formatNumber(post.id)

        );


        const category = createElement(

            "span",

            "post-category",

            "FIELD NOTE"

        );


        cardTop.append(number, category);


        // POST CONTENT.

        const content = createElement(

            "div",

            "post-card-content"

        );


        const title = createElement(

            "h3",

            "post-title",

            post.title

        );


        const body = createElement(

            "p",

            "post-body",

            post.body

        );


        content.append(title, body);


        // FOOTER.

        const footer = createElement(

            "div",

            "post-card-footer"

        );


        const meta = createElement(

            "span",

            "post-meta",

            `CONTRIBUTOR ${formatNumber(post.userId)}`

        );


        const openButton = createElement(

            "button",

            "post-open",

            "Read Conversation ↗"

        );


        openButton.type = "button";


        openButton.setAttribute(

            "aria-label",

            `Read comments for post ${post.id}`

        );


        // Button opens comments.

        openButton.addEventListener("click", () => {

            openComments(post.id);

        });


        footer.append(meta, openButton);


        // Assemble complete card.

        card.append(

            cardTop,

            content,

            footer

        );


        // Allow clicking anywhere on the card.

        card.addEventListener("click", event => {

            if (event.target.closest("button")) return;

            openComments(post.id);

        });


        // Keyboard accessibility.

        card.setAttribute("tabindex", "0");

        card.addEventListener("keydown", event => {

            if (

                event.target === card &&

                (event.key === "Enter" || event.key === " ")

            ) {

                event.preventDefault();

                openComments(post.id);

            }

        });


        postsGrid.appendChild(card);

    });


    // Animate newly rendered cards.

    animatePostCards();

}


/* ==========================================
   8. ANIMATE POST CARDS
========================================== */

function animatePostCards() {

    if (
        typeof gsap === "undefined" ||
        prefersReducedMotion.matches
    ) {
        return;
    }

    // Clean previous animations.
    state.cardAnimations.forEach(animation => {

        if (animation.scrollTrigger) {
            animation.scrollTrigger.kill();
        }

        animation.kill();
    });

    state.cardAnimations = [];

    const cards = postsGrid.querySelectorAll(".post-card");

    cards.forEach((card, index) => {

        const cardParts = card.querySelectorAll(
            ".post-card-top, .post-card-content, .post-card-footer"
        );

        // Each story gets its own scroll animation.
        const timeline = gsap.timeline({

            scrollTrigger: window.ScrollTrigger ? {
                trigger: card,
                start: "top 88%",
                once: true
            } : undefined

        });

        // Main card entrance.
        timeline.fromTo(
            card,
            {
                autoAlpha: 0,
                y: 55,
                scale: 0.95,
                rotationX: 3
            },
            {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                rotationX: 0,
                duration: 0.85,
                ease: "power3.out"
            }
        );

        // Content appears sequentially.
        timeline.fromTo(
            cardParts,
            {
                autoAlpha: 0,
                y: 18
            },
            {
                autoAlpha: 1,
                y: 0,
                duration: 0.5,
                stagger: 0.12,
                ease: "power2.out"
            },
            "-=0.35"
        );

        state.cardAnimations.push(timeline);

    });

    if (window.ScrollTrigger) {
        ScrollTrigger.refresh();
    }

}

/* ==========================================
   9. SEARCH FUNCTIONALITY
========================================== */

searchInput.addEventListener("input", () => {


    state.visibleCount = 9;


    clearSearchBtn.hidden = !searchInput.value;


    if (state.posts.length) {

        renderPosts();

    }

});


// Clear search.

clearSearchBtn.addEventListener("click", () => {


    searchInput.value = "";

    clearSearchBtn.hidden = true;

    state.visibleCount = 9;

    renderPosts();

    searchInput.focus();

});


/* ==========================================
   10. LOAD MORE POSTS
========================================== */

loadMoreBtn.addEventListener("click", () => {


    // Add nine additional posts.

    state.visibleCount += 9;


    // Re-render the cards.

    renderPosts();


});


/* ==========================================
   11. OPEN COMMENTS DRAWER
========================================== */

async function openComments(postId) {


    const post = state.posts.find(item => {

        return item.id === postId;

    });


    if (!post) return;


    // Remember the selected post.

    state.selectedPostId = postId;


    // Remember where the user was.

    state.lastFocusedElement = document.activeElement;


    // Prepare selected post.

    const title = createElement(

        "h3",

        "",

        post.title

    );


    const body = createElement(

        "p",

        "",

        post.body

    );


    selectedPost.replaceChildren(title, body);


    // Open drawer.

    commentsModal.hidden = false;

    document.body.classList.add("modal-open");
    if (lenis) lenis.stop();


    closeModalBtn.focus();


    // Slide-in animation.

    if (

        typeof gsap !== "undefined" &&

        !prefersReducedMotion.matches

    ) {

        gsap.fromTo(

            commentsDrawer,

            {

                x: 70,

                autoAlpha: 0

            },

            {

                x: 0,

                autoAlpha: 1,

                duration: 0.5,

                ease: "power3.out"

            }

        );

    }


    // Fetch comments.

    await loadComments(postId);

}


/* ==========================================
   12. FETCH COMMENTS
========================================== */

async function loadComments(postId) {


    // Cancel older comments request.

    if (state.commentsController) {

        state.commentsController.abort();

    }


    const controller = new AbortController();

    state.commentsController = controller;


    // Give each request a unique ID.

    const requestId = ++state.commentsRequestId;


    // Display comments loading state.

    commentsLoading.hidden = false;

    commentsError.hidden = true;

    commentsList.replaceChildren();


    commentCount.textContent = "LOADING...";


    retryCommentsBtn.disabled = true;


    try {


        // Fetch comments for selected post.

        const comments = await fetchData(

            `${API_URL}/posts/${postId}/comments`,

            controller.signal

        );


        // Ignore cancelled or outdated requests.

        if (

            controller.signal.aborted ||

            requestId !== state.commentsRequestId ||

            state.selectedPostId !== postId

        ) {

            return;

        }


        if (!Array.isArray(comments)) {

            throw new Error("Invalid comments data received.");

        }


        // Hide loading.

        commentsLoading.hidden = true;


        // Render comments.

        displayComments(comments);


        // Update count.

        commentCount.textContent =

            `${comments.length} COMMENTS`;


    } catch (error) {


        if (error.name === "AbortError") return;


        if (

            requestId !== state.commentsRequestId ||

            state.selectedPostId !== postId

        ) {

            return;

        }


        commentsLoading.hidden = true;

        commentsError.hidden = false;


        commentsErrorMessage.textContent =

            getErrorMessage(error);


        commentCount.textContent = "UNAVAILABLE";


    } finally {


        if (state.commentsController === controller) {

            state.commentsController = null;

        }


        if (requestId === state.commentsRequestId) {

            retryCommentsBtn.disabled = false;

        }

    }

}


/* ==========================================
   13. DISPLAY COMMENTS
========================================== */

function displayComments(comments) {


    commentsList.replaceChildren();


    comments.forEach((comment, index) => {


        const card = createElement(

            "article",

            "comment-card"

        );


        const number = createElement(

            "div",

            "comment-index",

            `VOICE / ${formatNumber(index + 1)}`

        );


        const name = createElement(

            "h4",

            "comment-name",

            comment.name

        );


        const email = createElement(

            "span",

            "comment-email",

            comment.email

        );


        const body = createElement(

            "p",

            "comment-body",

            comment.body

        );


        card.append(

            number,

            name,

            email,

            body

        );


        commentsList.appendChild(card);

    });


    // Staggered comment reveal.

    if (

        typeof gsap !== "undefined" &&

        !prefersReducedMotion.matches

    ) {

        gsap.fromTo(

            commentsList.children,

            {

                y: 20,

                autoAlpha: 0

            },

            {

                y: 0,

                autoAlpha: 1,

                duration: 0.5,

                stagger: 0.055,

                ease: "power2.out"

            }

        );

    }

}


/* ==========================================
   14. RETRY COMMENTS
========================================== */

retryCommentsBtn.addEventListener("click", () => {


    if (state.selectedPostId !== null) {

        loadComments(state.selectedPostId);

    }

});


/* ==========================================
   15. CLOSE COMMENTS DRAWER
========================================== */

function closeComments() {


    // Cancel pending request.

    if (state.commentsController) {

        state.commentsController.abort();

        state.commentsController = null;

    }


    state.commentsRequestId++;

    state.selectedPostId = null;


    // Close drawer.

    commentsModal.hidden = true;

    document.body.classList.remove("modal-open");
    if (lenis) lenis.start();


    commentsList.replaceChildren();


    // Return keyboard focus to previous element.

    if (

        state.lastFocusedElement &&

        typeof state.lastFocusedElement.focus === "function"

    ) {

        state.lastFocusedElement.focus();

    }

}


// Close button.

closeModalBtn.addEventListener("click", closeComments);


// Click outside drawer.

commentsModal.addEventListener("click", event => {

    if (event.target === commentsModal) {

        closeComments();

    }

});


// Escape key.

document.addEventListener("keydown", event => {

    if (

        event.key === "Escape" &&

        !commentsModal.hidden

    ) {

        closeComments();

    }

});


/* ==========================================
   16. RETRY POSTS
========================================== */

retryBtn.addEventListener("click", () => {

    loadPosts();

});


/* ==========================================
   17. MOBILE NAVIGATION
========================================== */

menuBtn.addEventListener("click", () => {


    const isOpen = navLinks.classList.toggle("open");


    menuBtn.classList.toggle("active", isOpen);


    menuBtn.setAttribute(

        "aria-expanded",

        String(isOpen)

    );

});


// Close navigation after clicking a link.

navLinks.querySelectorAll("a").forEach(link => {


    link.addEventListener("click", () => {


        navLinks.classList.remove("open");

        menuBtn.classList.remove("active");

        menuBtn.setAttribute("aria-expanded", "false");

    });

});


/* ==========================================
   18. GSAP MAIN ANIMATIONS
========================================== */

function initializeAnimations() {


    if (

        typeof gsap === "undefined" ||

        prefersReducedMotion.matches

    ) {

        return;

    }


    // Enable ScrollTrigger.

    if (window.ScrollTrigger) {

        gsap.registerPlugin(ScrollTrigger);

    }


    /* HERO — TEXT FIRST, GRAPHIC SECOND */

    const intro = gsap.timeline({

        defaults: {

            ease: "power3.out"

        }

    });


    intro

        .from(".hero-eyebrow", {

            y: 25,

            autoAlpha: 0,

            duration: 0.7

        })


        .from(".hero-title", {

            y: 75,

            autoAlpha: 0,

            duration: 1

        }, "-=0.2")


        .from(".hero-description", {

            y: 25,

            autoAlpha: 0,

            duration: 0.75

        }, "-=0.4")


        .from(".hero-actions", {

            y: 20,

            autoAlpha: 0,

            duration: 0.7

        }, "-=0.35")


        .from(".hero-stats", {

            y: 20,

            autoAlpha: 0,

            duration: 0.7

        }, "-=0.3")


        // Custom visual enters AFTER hero text.

        .from(".hero-artboard", {

            x: 65,

            y: 40,

            rotation: 3,

            scale: 0.94,

            autoAlpha: 0,

            duration: 1.2

        }, "+=0.1")


        .from(".visual-index", {

            y: 15,

            autoAlpha: 0,

            duration: 0.5

        }, "-=0.4");


    /* HERO GRAPHIC MOTION */

    gsap.to(".art-orbit", {

        rotation: 360,

        duration: 35,

        ease: "none",

        repeat: -1,

        transformOrigin: "center center"

    });


    gsap.to(".art-circle", {

        scale: 1.12,

        duration: 3,

        repeat: -1,

        yoyo: true,

        ease: "sine.inOut"

    });


    gsap.to(".art-stamp", {

        y: -9,

        duration: 2.3,

        repeat: -1,

        yoyo: true,

        ease: "sine.inOut"

    });


    /* SCROLL REVEALS */

    if (window.ScrollTrigger) {


        const revealElements = document.querySelectorAll(

            ".section-heading, .explore-toolbar, .about-copy, .about-feature, .footer-brand, .footer-links, .footer-note, .footer-bottom"

        );


        revealElements.forEach((element, index) => {


            gsap.from(element, {

                y: 40,

                autoAlpha: 0,

                duration: 0.9,

                delay: index * 0.025,

                ease: "power3.out",

                scrollTrigger: {

                    trigger: element,

                    start: "top 88%",

                    once: true

                }

            });

        });


        // Reveal the about feature rows one by one.

        gsap.from(".feature-row", {

            x: 35,

            autoAlpha: 0,

            duration: 0.7,

            stagger: 0.15,

            ease: "power3.out",

            scrollTrigger: {

                trigger: ".about-feature",

                start: "top 80%",

                once: true

            }

        });


        ScrollTrigger.refresh();

    }

}


/* ==========================================
   19. START POSTLY
========================================== */
function startPostly() {

    initializeSmoothScroll();

    initializeAnimations();

    loadPosts();

}
// Start after the HTML is ready.

if (document.readyState === "loading") {

    document.addEventListener(

        "DOMContentLoaded",

        startPostly,

        { once: true }

    );

} else {

    startPostly();

}
