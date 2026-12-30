
FROM node:26

RUN npm install -g yarn@1.22.22

WORKDIR /home/node

COPY package*.json ./

COPY yarn*.lock ./

COPY tsconfig*.json ./

RUN yarn install

COPY . ./

RUN yarn run build
