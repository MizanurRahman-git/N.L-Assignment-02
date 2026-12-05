# EventHive

EventHive is an event management and ticket booking application with user registration, login, and role-based access control (RBAC). Organizers create and manage their own events, and users book seats for events that still have availability.

## Links

| Resource | URL |
| --- | --- |
| Live Deployment | https://assignment-2-zeta-beige.vercel.app |
| Interview Video | [Watch on Google Drive](https://drive.google.com/file/d/1liUSsVGoTjgJ4xCrJ7UhYOEVrWxuI56T/view?pli=1) |

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [User Roles](#user-roles)
- [Permissions](#permissions)
- [Business Rules](#business-rules)
- [Typical Workflow](#typical-workflow)
- [Health Check](#health-check)

## Project Overview

The application connects two kinds of users:

- **Organizers**, who publish events and manage them.
- **Attendees**, who browse events and book tickets.

Access is controlled by role and by ownership. Being an Organizer is not enough to modify an event: the Organizer must also be the one who created it.

## Key Features

- **User Management:** user creation and login
- **Role-Based Access Control:** separate `Organizer` and `Attendee` roles
- **Event Management:** Organizers create, update, and delete their own events
- **Ownership Protection:** no Organizer can modify another Organizer's event
- **Event Browsing:** every user can view the events created by all Organizers
- **Seat Booking:** tickets can be booked while seats are available
- **Booking Cancellation:** users can cancel their own bookings

## User Roles

### Organizer

- Creates new events
- Manages their own events (`PATCH`, `PUT`, `DELETE`)
- Views events from all Organizers
- Books seats for events created by **other** Organizers
- Cannot book a ticket for their **own** event

### Attendee

- Views all events
- Books a ticket for any event with available seats
- Cancels their own bookings


## Business Rules

1. **Event ownership:** only the Organizer who created an event can `PATCH`, `PUT`, or `DELETE` it.
2. **Public visibility among users:** every user can see the events of every Organizer.
3. **Seat availability:** a booking is allowed only when the event has available seats.
4. **No self-booking:** an Organizer cannot book a seat or take a ticket for their own event.
5. **Cancellation:** a user can cancel a booking that they made themselves.

## Typical Workflow

**Organizer**

1. Create an account with the Organizer role
2. Log in
3. Create an event
4. Update or delete that event when needed

**Attendee**

1. Create an account with the Attendee role
2. Log in
3. Browse the events
4. Book a ticket for an event with available seats
5. Cancel the booking if required


## Author

**EventHive**
