FROM node:18-alpine

# Install languages (Python, Java, GCC for C++)
RUN apk add --no-cache python3 openjdk17-jdk g++ make bash

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .

EXPOSE 2000
CMD ["node", "index.js"]
