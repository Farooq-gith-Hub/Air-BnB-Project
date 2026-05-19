if (process.env.NODE_ENV != "production") {
  require("dotenv").config();
}

const dns = require("dns");

dns.setDefaultResultOrder("ipv4first");
dns.setServers(["8.8.8.8", "8.0.8.0", "1.1.1.1", "1.0.0.1"]);

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const methodOverride = require("method-override");
const path = require("path");
const { title } = require("process");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

// router require
const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");

// Ejs Mate
app.engine("ejs", ejsMate);

app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

//  for Parse the data that are comming from request.body
app.use(express.urlencoded({ extended: true }));
//---------- For EJS
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

//------- For mongoose
const dbUrl = process.env.ATLASDB_URL;
main()
  .then(() => {
    console.log("DB Connection Successful!");
  })
  .catch((err) => {
    console.log(err);
  });
async function main() {
  await mongoose.connect(dbUrl);
}
const store= MongoStore.create({
  mongoUrl: dbUrl,
  crypto:{
    secret:process.env.SECRET,
    touchAfter:24*3600,
  }
});
store.on("error",()=>{
  console.log("Error in Mongo Session Store",err);
  
})


const sessionOptions = {
  store,
  secret: "mysupersecretcode",
  resave: false,
  saveUninitialized: true,
  cookie: {
    expires: Date.now() + 7 * 2 * 60 * 60 * 1000,
    maxAge: 7 * 2 * 60 * 60 * 1000,
    httpOnly: true,
  },
};



app.use(session(sessionOptions));
app.use(flash());

app.use(passport.initialize()); // Initialize
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Locals
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.currUser = req.user;
  next();
});

app.get("/", (req, res) => {
  res.send("Hello i am root!");
  console.log(req.session.cookie);
});

app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);

app.use((req, res, next) => {
  next(new ExpressError(404, "Page Not Found"));
});

// Middleware

app.use((err, req, res, next) => {
  let { statusCode = 500, message = "Something is wrong " } = err;
  res.status(statusCode).render("error.ejs", { message });
  // res.status(statusCode).send(message);
});

app.listen(3000, () => {
  console.log("Server is Working");
});
