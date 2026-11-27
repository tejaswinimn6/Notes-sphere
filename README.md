
# NoteSphere – Smart Notes Management System

NoteSphere is a cloud-based notes management application that allows users to create, edit, delete, search, organize, and manage their personal notes securely from anywhere.

 ## Features

- User Registration and Login
- Firebase Authentication
- Forgot Password functionality
- Create, Edit, and Delete Notes
- Cloud Storage using Firebase Firestore
- Search Notes
- Favourite Notes
- Pin Important Notes
- Category-based Organization
- Sort Notes by Date and Title
- User Profile Information
- Automatic Date and Time Tracking
- Responsive Design for Mobile and Desktop
- Secure User-specific Data Access

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Firebase Authentication
- Firebase Cloud Firestore
- Git and GitHub
- Visual Studio Code

## Project Structure

NoteSphere/
- index.html
- style.css
- script.js
- firebase.example.js
- .gitignore
- README.md

## How to Run the Project

1. Clone this repository.
2. Open the project folder in Visual Studio Code.
3. Create a copy of `firebase.example.js` and rename it to `firebase.js`.
4. Add your own Firebase project configuration inside `firebase.js`.
5. Enable Email/Password authentication in Firebase Authentication.
6. Create a Cloud Firestore database.
7. Apply the Firestore security rules provided below.
8. Open `index.html` using the VS Code Live Server extension.

## Firestore Security Rules

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/notes/{noteId} {
      allow read, write: if request.auth != null
                         && request.auth.uid == userId;
    }
  }
}
```

## Learning Outcomes

Through this project, I gained practical experience in:

- Frontend web development
- JavaScript programming
- Firebase integration
- User authentication
- Cloud database operations
- CRUD operations
- Responsive web design
- Version control using Git and GitHub

## Project Status

Completed – Core features implemented and tested.

---

Developed as a personal portfolio project.
