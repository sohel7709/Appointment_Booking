# MongoDB / Atlas setup & running the app

This document explains how to configure the project to use a MongoDB Atlas connection string, run the application locally with the connection, and set up an IDE run configuration.

1) Use environment variable (recommended)

- The application reads the connection URI from `spring.data.mongodb.uri` in `src/main/resources/application.properties`:

  spring.data.mongodb.uri=${MONGODB_URI:mongodb://localhost:27017/booking_saas}

- Create a `.env` locally (copy `.env.example`) and set `MONGODB_URI` to your Atlas connection string. Example:

  MONGODB_URI='mongodb+srv://SOHEL9730:REPLACE_WITH_PASSWORD@lab-blackbox.ebb8usv.mongodb.net/booking_saas?retryWrites=true&w=majority'

- Load into your zsh session (temporary):

  export MONGODB_URI='mongodb+srv://SOHEL9730:REPLACE_WITH_PASSWORD@lab-blackbox.ebb8usv.mongodb.net/booking_saas?retryWrites=true&w=majority'

2) Run the Spring Boot app (zsh)

- One-liner without exporting permanently:

  MONGODB_URI='mongodb+srv://SOHEL9730:REPLACE_WITH_PASSWORD@lab-blackbox.ebb8usv.mongodb.net/booking_saas?retryWrites=true&w=majority' ./mvnw spring-boot:run

- Or export and then run:

  export MONGODB_URI='mongodb+srv://SOHEL9730:REPLACE_WITH_PASSWORD@lab-blackbox.ebb8usv.mongodb.net/booking_saas?retryWrites=true&w=majority'
  ./mvnw spring-boot:run

3) Test connection with mongosh

- If you have mongosh installed locally:

  mongosh "mongodb+srv://SOHEL9730:REPLACE_WITH_PASSWORD@lab-blackbox.ebb8usv.mongodb.net/booking_saas"

4) IntelliJ / JetBrains run configuration

- Open Run > Edit Configurations…
- Select your Spring Boot run configuration or add a new "Spring Boot" config.
- In the "Environment variables" field add:

  MONGODB_URI=mongodb+srv://SOHEL9730:REPLACE_WITH_PASSWORD@lab-blackbox.ebb8usv.mongodb.net/booking_saas?retryWrites=true&w=majority

5) Atlas checklist and security

- Make sure the Atlas user exists and the password is correct.
- Add your current IP address to Atlas Network Access (or configure appropriate VPC peering). Avoid using 0.0.0.0/0 in production.
- Rotate the password immediately if it was exposed. Use a secret manager for production (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault, etc.).
- Consider creating least-privilege users (read-only for analytics, limited write for services).

6) Notes

- The repo now contains `.env.example` to document the required environment variables. Do not commit real secrets.
- If you want, I can add a CI example showing how to set this secret in GitHub Actions, GitLab CI, or whatever runner you use.

