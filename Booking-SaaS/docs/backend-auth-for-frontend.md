Backend authentication summary for frontend
========================================

This file documents the dev-seeded user accounts and how the frontend should authenticate with the backend.

Seeded accounts (dev profile only)
- Run the application with the `dev` profile (application-dev.properties present).
- The DevDataLoader seeds these accounts on startup if the database is empty.

1) SUPER_ADMIN
   - email: superadmin@booking.local
   - password: SuperAdmin123!
   - role: SUPER_ADMIN
   - clinicId: null

2) CLINIC_ADMIN
   - email: clinicadmin@clinic1.local
   - password: ClinicAdmin123!
   - role: CLINIC_ADMIN
   - clinicId: clinic-1
   - clinicSlug: sunrise-dental

3) DOCTOR
   - email: doctor@clinic1.local
   - password: Doctor123!
   - role: DOCTOR
   - clinicId: clinic-1

4) RECEPTIONIST
   - email: receptionist@clinic1.local
   - password: Reception123!
   - role: RECEPTIONIST
   - clinicId: clinic-1

Auth endpoints (existing)
- POST /auth/login  — body: { "email": "...", "password": "..." }
  - Success response: ApiResponse<AuthResponse> with fields:
    - tokenType ("Bearer"), accessToken, refreshToken, expiresIn, userId, email, role, clinicId, fullName
  - The backend uses JWT Bearer tokens. The access token must be sent in the Authorization header:
    Authorization: Bearer <accessToken>

- POST /auth/refresh — body: { "refreshToken": "..." }
- POST /auth/logout — requires Authorization header (invalidates tokens)
- POST /auth/change-password — requires Authorization header

Frontend examples (curl)

Login (example for clinic admin):

```bash
curl -X POST http://localhost:8080/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"clinicadmin@clinic1.local","password":"ClinicAdmin123!"}'
```

Successful response's accessToken should be stored client-side (in memory or HttpOnly cookie depending on security model). Use it for protected requests:

```bash
curl http://localhost:8080/clinics -H "Authorization: Bearer <accessToken>"
```

Notes and recommendations
- The DevDataLoader runs only when the `dev` profile is active. Do not rely on these credentials in production.
- Passwords are bcrypt-hashed by the loader. The AuthService uses Spring AuthenticationManager + PasswordEncoder.
- If you need different credentials or more seeded clinics/users, tell me the exact emails, passwords, clinicIds and I will update the loader.

