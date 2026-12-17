# Core System Design Document

## 1. User Stories

1. As a visitor, I want to register an account so that I can access the platform.
2. As a user, I want to log in securely so that I can use my account.
3. As a user, I want to create a community so that people with shared interests can connect.
4. As a user, I want to view available communities so that I can discover groups.
5. As a user, I want to search communities by name so that I can find relevant groups.
6. As a community member, I want to join a community so that I can participate in its activities.
7. As a community administrator, I want to manage members so that the community remains organized.
8. As a system administrator, I want to manage users and communities so that the platform operates properly.

## 2. Roles

### System-Level Roles

- **System Administrator:** Manages the entire platform, users, permissions and system settings.
- **Registered User:** Can create communities, discover communities and participate in communities.

### Community-Level Roles

- **Community Owner:** Creates a community and has full control over its settings and members.
- **Community Moderator:** Manages community activities, membership and content.
- **Community Member:** Participates in community discussions and activities.

## 3. Entities

### User
- id
- name
- email
- password
- systemRole
- createdAt

### Community
- id
- name
- description
- type
- createdAt

### Membership
- id
- userId
- communityId
- role
- joinedAt

### Post
- id
- communityId
- userId
- content
- createdAt

### Comment
- id
- postId
- userId
- content
- createdAt

## 4. API

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/users/register | Register a user |
| POST | /api/users/login | Authenticate a user |
| GET | /api/communities | Retrieve all communities |
| GET | /api/communities?search=name | Search communities by name |
| GET | /api/communities/:id | Retrieve a community by ID |
| POST | /api/communities | Create a community |
| POST | /api/communities/:id/join | Join a community |
| GET | /api/communities/:id/members | Retrieve community members |
| POST | /api/communities/:id/posts | Create a community post |
| GET | /api/posts/:id/comments | Retrieve comments |
| POST | /api/posts/:id/comments | Create a comment |

### Storage Strategy

The first implementation of the Communities Module will use an in-memory array inside the CommunitiesService.

Data will be lost when the server restarts. In the next development phase, the service will be updated to use MongoDB while keeping the controller interface unchanged.