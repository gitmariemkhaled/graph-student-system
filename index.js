import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import typeDefs from "./schema.js";
import resolvers from "./resolvers.js";
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET || "MY_SECRET_KEY";

const server = new ApolloServer({
  typeDefs,
  resolvers,
});

const { url } = await startStandaloneServer(server, {
  listen: { port: 4000 },
  context: async ({ req }) => {
    const auth = req.headers.authorization || "";
    const token = auth.split(" ")[1];
    let user = null;

    if (token) {
      try {
        user = jwt.verify(token, SECRET);
      } catch (err) {
        console.error("Invalid token:", err.message);
      }
    }

    return { user };
  },
});

console.log(` Server ready at ${url}`);
