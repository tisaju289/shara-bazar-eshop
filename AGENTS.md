# Project Architecture Rules

- Order records keep purchase-time names, quantities, units, and prices; admin views resolve current product images by stored product ID so historical pricing stays immutable.
- Disable browser and router scroll-position restoration so page reloads do not restore stale positions near the footer; retain normal route top/hash scrolling.
- Visitor reports record one pseudonymous visit per browser tab session, independently of third-party pixels, and never persist IP addresses or direct contact fields; derive approximate city/country from request metadata when available and store precise coordinates only after browser geolocation permission, to respect visitor consent while avoiding network-address retention.