
// ==========================================
// NOTESPHERE - MAIN JAVASCRIPT
// ==========================================

const auth = window.auth;
const db = window.db;

// HTML ELEMENTS

const authSection = document.getElementById("authSection");
const dashboard = document.getElementById("dashboard");

const authForm = document.getElementById("authForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const signupBtn = document.getElementById("signupBtn");
const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");
const authMessage = document.getElementById("authMessage");

const profileEmail = document.getElementById("profileEmail");
const profileAvatar = document.getElementById("profileAvatar");
const accountCreatedAt = document.getElementById("accountCreatedAt");

const logoutBtn = document.getElementById("logoutBtn");

const createBtn = document.getElementById("createBtn");
const noteModal = document.getElementById("noteModal");
const noteForm = document.getElementById("noteForm");
const noteTitle = document.getElementById("noteTitle");
const noteContent = document.getElementById("noteContent");
const noteCategory = document.getElementById("noteCategory");
const saveNoteBtn = document.getElementById("saveNoteBtn");
const cancelBtn = document.getElementById("cancelBtn");
const modalTitle = document.getElementById("modalTitle");

const notesContainer = document.getElementById("notesContainer");
const noteCount = document.getElementById("noteCount");
const searchInput = document.getElementById("searchInput");
const sortSelect = document.getElementById("sortSelect");
const collectionTitle = document.getElementById("collectionTitle");

// GLOBAL VARIABLES

let currentUser = null;
let notes = [];
let editingNoteId = null;
let currentPage = "dashboard";
let currentCategory = null;
let unsubscribeNotes = null;


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function showAuthMessage(message, isError = false) {
    authMessage.textContent = message;
    authMessage.style.color = isError ? "#e74c3c" : "#2e9b62";
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}

function getDate(timestamp) {
    if (!timestamp) return null;

    const date = timestamp.toDate
        ? timestamp.toDate()
        : new Date(timestamp);

    return isNaN(date.getTime()) ? null : date;
}

function formatDateTime(timestamp) {
    const date = getDate(timestamp);

    if (!date) return "Not available";

    return date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


// ==========================================
// USER PROFILE
// ==========================================

function displayUserProfile(user) {

    profileEmail.textContent = user.email || "User";

    profileAvatar.textContent =
        (user.email || "U").charAt(0).toUpperCase();

    const creationTime = user.metadata.creationTime;

    if (creationTime) {

        const creationDate = new Date(creationTime);

        accountCreatedAt.textContent =
            "Joined " + creationDate.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
            });

    } else {

        accountCreatedAt.textContent = "Account information";

    }
}


// ==========================================
// USER LOGIN
// ==========================================

authForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    try {

        showAuthMessage("Logging in...");

        await auth.signInWithEmailAndPassword(email, password);

        showAuthMessage("Login successful!");

    } catch (error) {

        showAuthMessage(error.message, true);

    }

});


// ==========================================
// USER SIGNUP
// ==========================================

signupBtn.addEventListener("click", async function() {

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
        showAuthMessage("Please enter your email and password.", true);
        return;
    }

    try {

        showAuthMessage("Creating your account...");

        await auth.createUserWithEmailAndPassword(email, password);

        showAuthMessage("Account created successfully!");

    } catch (error) {

        showAuthMessage(error.message, true);

    }

});


// ==========================================
// FORGOT PASSWORD
// ==========================================

forgotPasswordBtn.addEventListener("click", async function(event) {

    event.preventDefault();

    const email = emailInput.value.trim();

    if (!email) {
        showAuthMessage("Please enter your registered email first.", true);
        emailInput.focus();
        return;
    }

    try {

        showAuthMessage("Sending password reset email...");

        await auth.sendPasswordResetEmail(email);

        showAuthMessage("Password reset email sent! Please check your inbox.");

    } catch (error) {

        showAuthMessage(error.message, true);

    }

});


// ==========================================
// AUTHENTICATION STATE
// ==========================================

auth.onAuthStateChanged(function(user) {

    currentUser = user;

    if (user) {

        authSection.hidden = true;
        dashboard.hidden = false;

        displayUserProfile(user);
        loadNotes(user.uid);

    } else {

        authSection.hidden = false;
        dashboard.hidden = true;

        notes = [];
        notesContainer.innerHTML = "";

        if (unsubscribeNotes) {
            unsubscribeNotes();
            unsubscribeNotes = null;
        }

    }

});


// ==========================================
// LOGOUT
// ==========================================

logoutBtn.addEventListener("click", async function() {

    try {

        await auth.signOut();

        showAuthMessage("You have logged out successfully.");

    } catch (error) {

        alert(error.message);

    }

});


// ==========================================
// LOAD NOTES FROM FIRESTORE
// ==========================================

function loadNotes(userId) {

    if (unsubscribeNotes) {
        unsubscribeNotes();
    }

    unsubscribeNotes = db
        .collection("users")
        .doc(userId)
        .collection("notes")
        .orderBy("updatedAt", "desc")
        .onSnapshot(function(snapshot) {

            notes = snapshot.docs.map(function(doc) {

                return {
                    id: doc.id,
                    ...doc.data()
                };

            });

            displayNotes();

        }, function(error) {

            console.error("Error loading notes:", error);
            alert("Unable to load notes: " + error.message);

        });

}


// ==========================================
// OPEN CREATE NOTE MODAL
// ==========================================

createBtn.addEventListener("click", function() {

    editingNoteId = null;

    noteForm.reset();

    modalTitle.textContent = "Create New Note";
    saveNoteBtn.textContent = "Save Note";

    noteModal.hidden = false;

});


// ==========================================
// CLOSE NOTE MODAL
// ==========================================

cancelBtn.addEventListener("click", function() {

    noteModal.hidden = true;

    noteForm.reset();

    editingNoteId = null;

});


// ==========================================
// CREATE AND UPDATE NOTES
// ==========================================

noteForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (!currentUser) return;

    const title = noteTitle.value.trim();
    const content = noteContent.value.trim();
    const category = noteCategory.value;

    if (!title || !content) {
        alert("Please enter both title and content.");
        return;
    }

    saveNoteBtn.disabled = true;

    try {

        const notesRef = db
            .collection("users")
            .doc(currentUser.uid)
            .collection("notes");

        if (editingNoteId) {

            await notesRef.doc(editingNoteId).update({

                title: title,
                content: content,
                category: category,

                updatedAt: firebase.firestore.FieldValue.serverTimestamp()

            });

        } else {

            await notesRef.add({

                title: title,
                content: content,
                category: category,

                favorite: false,
                isFavorite: false,
                pinned: false,

                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()

            });

        }

        noteModal.hidden = true;
        noteForm.reset();
        editingNoteId = null;

    } catch (error) {

        alert("Unable to save note: " + error.message);

    } finally {

        saveNoteBtn.disabled = false;

    }

});


// ==========================================
// DISPLAY AND SORT NOTES
// ==========================================

function displayNotes() {

    const searchTerm = searchInput.value.toLowerCase().trim();

    const filteredNotes = notes.filter(function(note) {

        const matchesSearch =
            (note.title || "").toLowerCase().includes(searchTerm) ||
            (note.content || "").toLowerCase().includes(searchTerm);

        const matchesPage =
            currentPage === "favorites"
                ? (note.favorite || note.isFavorite)
                : true;

        const matchesCategory =
            currentCategory
                ? note.category === currentCategory
                : true;

        return matchesSearch && matchesPage && matchesCategory;

    });


    // SORTING

    const sortOption = sortSelect.value;

    filteredNotes.sort(function(a, b) {

        // Pinned notes always remain at the top

        const pinDifference =
            Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));

        if (pinDifference !== 0) {
            return pinDifference;
        }

        const dateA = getDate(a.updatedAt)?.getTime() || 0;
        const dateB = getDate(b.updatedAt)?.getTime() || 0;

        const titleA = (a.title || "").toLowerCase();
        const titleB = (b.title || "").toLowerCase();

        if (sortOption === "newest") {
            return dateB - dateA;
        }

        if (sortOption === "oldest") {
            return dateA - dateB;
        }

        if (sortOption === "az") {
            return titleA.localeCompare(titleB);
        }

        if (sortOption === "za") {
            return titleB.localeCompare(titleA);
        }

        return dateB - dateA;

    });


    // NOTE COUNT

    noteCount.textContent =
        filteredNotes.length +
        (filteredNotes.length === 1 ? " Note" : " Notes");


    // EMPTY STATE

    if (filteredNotes.length === 0) {

        notesContainer.innerHTML = `
            <div class="empty-state">
                <h3>No notes found</h3>
                <p>Create a new note or try another search.</p>
            </div>
        `;

        return;

    }


    // DISPLAY NOTES

    notesContainer.innerHTML = filteredNotes.map(function(note) {

        const favorite = note.favorite || note.isFavorite;
        const pinned = Boolean(note.pinned);

        return `
            <div class="note-card">

                ${pinned ? '<div class="note-category">📌 Pinned</div>' : ''}

                <div class="note-category">
                    ${escapeHTML(note.category || "Personal")}
                </div>

                <h3>${escapeHTML(note.title)}</h3>

                <p>${escapeHTML(note.content)}</p>

                <div class="note-date">
                    Created: ${formatDateTime(note.createdAt)}
                </div>

                <div class="note-date">
                    Last modified: ${formatDateTime(note.updatedAt)}
                </div>

                <div class="note-actions">

                    <button data-action="pin" data-id="${escapeHTML(note.id)}">
                        ${pinned ? "📌 Unpin" : "📍 Pin"}
                    </button>

                    <button data-action="favorite" data-id="${escapeHTML(note.id)}">
                        ${favorite ? "★ Unfavourite" : "☆ Favourite"}
                    </button>

                    <button data-action="edit" data-id="${escapeHTML(note.id)}">
                        Edit
                    </button>

                    <button data-action="delete" data-id="${escapeHTML(note.id)}">
                        Delete
                    </button>

                </div>

            </div>
        `;

    }).join("");

}


// ==========================================
// NOTE ACTIONS
// ==========================================

notesContainer.addEventListener("click", function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const noteId = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit") {
        editNote(noteId);
    }

    if (action === "delete") {
        deleteNote(noteId);
    }

    if (action === "favorite") {
        toggleFavorite(noteId);
    }

    if (action === "pin") {
        togglePin(noteId);
    }

});


// ==========================================
// EDIT NOTE
// ==========================================

function editNote(noteId) {

    const note = notes.find(function(item) {
        return item.id === noteId;
    });

    if (!note) return;

    editingNoteId = noteId;

    noteTitle.value = note.title || "";
    noteContent.value = note.content || "";
    noteCategory.value = note.category || "Personal";

    modalTitle.textContent = "Edit Note";
    saveNoteBtn.textContent = "Update Note";

    noteModal.hidden = false;

}


// ==========================================
// DELETE NOTE
// ==========================================

async function deleteNote(noteId) {

    if (!currentUser) return;

    const confirmed = confirm("Are you sure you want to delete this note?");

    if (!confirmed) return;

    try {

        await db
            .collection("users")
            .doc(currentUser.uid)
            .collection("notes")
            .doc(noteId)
            .delete();

    } catch (error) {

        alert("Unable to delete note: " + error.message);

    }

}


// ==========================================
// FAVOURITE NOTES
// ==========================================

async function toggleFavorite(noteId) {

    if (!currentUser) return;

    const note = notes.find(function(item) {
        return item.id === noteId;
    });

    if (!note) return;

    const newFavoriteStatus = !(note.favorite || note.isFavorite);

    try {

        await db
            .collection("users")
            .doc(currentUser.uid)
            .collection("notes")
            .doc(noteId)
            .update({

                favorite: newFavoriteStatus,
                isFavorite: newFavoriteStatus,

                updatedAt: firebase.firestore.FieldValue.serverTimestamp()

            });

    } catch (error) {

        alert("Unable to update favourite: " + error.message);

    }

}


// ==========================================
// PIN AND UNPIN NOTES
// ==========================================

async function togglePin(noteId) {

    if (!currentUser) return;

    const note = notes.find(function(item) {
        return item.id === noteId;
    });

    if (!note) return;

    const newPinnedStatus = !Boolean(note.pinned);

    try {

        await db
            .collection("users")
            .doc(currentUser.uid)
            .collection("notes")
            .doc(noteId)
            .update({

                pinned: newPinnedStatus

            });

    } catch (error) {

        alert("Unable to pin or unpin note: " + error.message);

    }

}


// ==========================================
// SEARCH NOTES
// ==========================================

searchInput.addEventListener("input", function() {

    displayNotes();

});


// ==========================================
// SORT NOTES
// ==========================================

sortSelect.addEventListener("change", function() {

    displayNotes();

});


// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

document.querySelectorAll(".menu-item").forEach(function(item) {

    item.addEventListener("click", function(event) {

        event.preventDefault();

        const page = this.dataset.page;
        const category = this.dataset.category;

        if (page) {

            currentPage = page;
            currentCategory = null;

            if (page === "dashboard") {
                collectionTitle.textContent = "Your Collection";
            }

            if (page === "favorites") {
                collectionTitle.textContent = "Favourite Notes";
            }

            if (page === "all") {
                collectionTitle.textContent = "All Notes";
            }

        }

        if (category) {

            currentCategory = category;
            currentPage = "all";

            collectionTitle.textContent = category + " Notes";

        }

        document.querySelectorAll(".menu-item").forEach(function(menuItem) {

            menuItem.classList.remove("active");

        });

        this.classList.add("active");

        displayNotes();

    });

});


// ==========================================
// NOTESPHERE COMPLETE
// ==========================================
