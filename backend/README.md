# Getting Started with [Fastify-CLI](https://www.npmjs.com/package/fastify-cli)
This project was bootstrapped with Fastify-CLI.

## Available Scripts

In the project directory, you can run:

### `npm run dev`

To start the app in dev mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

### `npm start`

For production mode

### `npm run test`

Run the test cases.

## RabbitMQ

From the repository root, run `docker compose up -d --build backend` to start
the backend and its dependencies. Compose keeps RabbitMQ on its private network
and saves broker data in the `rabbitmq-data` volume. The backend declares a
durable quorum queue named `summaries` when it connects.

The Compose credentials are for local development. Set `RABBITMQ_USER` and
`RABBITMQ_PASSWORD` in the Compose environment before creating the broker volume
to choose different credentials. RabbitMQ applies the default user settings when
initializing an empty data directory.

When running Fastify outside Compose, set `RABBITMQ_URL` to your broker's AMQP
URL. If neither `RABBITMQ_URL` nor `RABBITMQ_HOST` is set, Fastify starts without
a broker connection. The existing summaries endpoint still processes requests
synchronously.

## Learn More

To learn Fastify, check out the [Fastify documentation](https://fastify.dev/docs/latest/).
