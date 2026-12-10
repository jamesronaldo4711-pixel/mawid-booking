# موعد — Appointment Booking System

A booking system for clinics, salons and any business that works on time slots. Runs entirely in the browser: no server, no account, no monthly fee.

**Live demo:** https://jamesronaldo4711-pixel.github.io/mawid-booking/

## What it does

- Services with a duration and a price, edited in place
- Opening hours per weekday, a slot length you set, and closed days
- A day grid of free and taken slots; tapping a free slot opens the booking form
- Double booking blocked: a taken slot cannot be saved over, and the form marks taken times
- Bookings list for the day with **done** and **cancel** actions
- Daily totals: how many appointments, how many done, how many left, and the day's revenue
- A WhatsApp confirmation link per booking, pre-filled with the date, time and service
- Print the day's schedule in A4
- Arabic RTL interface with an English switch
- JSON backup and restore, all data in the browser

## Why it is built this way

A small clinic does not need a subscription to see today's appointments. This is three static files that work offline and cost nothing to host. The data stays on the machine that runs it.

## Stack

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies except a Google Fonts link that degrades gracefully.

## Files

| File | Purpose |
|---|---|
| `index.html` | Views: today, booking grid, services, settings |
| `style.css` | Design system, RTL, print layout |
| `app.js` | Slot engine, booking rules, rendering, print, backup |

## Running locally

Open `index.html`. That is all.

## Author

Islam Fouda — web and app development, Egypt.
