const axios = require("axios").default;
const path = require("path");
const fs = require("fs");
const setPic = require("./getPic");
const genIndex = require("./genIndex");
const {
  generateMarkupLocal,
  generateMarkupRemote,
} = require("./generateMarkup");

require("dotenv").config();

// Default card values (also set in netlify.toml). When PIC is not configured,
// the bundled sample picture is used instead of failing.
let useSamplePic = false;
if (!process.env.NAME) {
  process.env.NAME = "Jannatul Ferdoush Jerin";
}
if (!process.env.NICKNAME) process.env.NICKNAME = "Jerin";
if (!process.env.HBD_MSG) process.env.HBD_MSG = "সারা জীবন আমার সাথে থেকো";
if (!process.env.PIC) {
  console.warn("WARNING: PIC is not set. Using the bundled sample picture.");
  useSamplePic = true;
}

const picPath = process.env.PIC;
const msgPath = process.env.SCROLL_MSG;
const letterPath = path.join(__dirname, "../SCROLL_MSG.txt");
const samplePicPath = path.join(__dirname, "../local/sample-pic.jpeg");

//Local initialization
const setLocalData = async () => {
  try {
    const pic = useSamplePic
      ? samplePicPath
      : path.join(__dirname, "../local/", picPath);
    let markup = "";
    if (msgPath) {
      const text = fs.readFileSync(path.join(__dirname, "../local/", msgPath), {
        encoding: "utf-8",
      });
      markup = generateMarkupLocal(text);
    }
    await setPic(pic);
    genIndex(markup);
  } catch (e) {
    throw new Error(e.message);
  }
};

//Remote initialization
const setRemoteData = async () => {
  try {
    let res;
    let pic = samplePicPath;
    if (!useSamplePic) {
      res = await axios.get(picPath, {
        responseType: "arraybuffer",
      });
      pic = res.data;
    }
    let markup = "";
    if (msgPath && !/^https?:\/\//.test(msgPath)) {
      // SCROLL_MSG set to the letter text itself ("\n" starts a new paragraph)
      markup = generateMarkupLocal(msgPath.replace(/\\n/g, "\n"));
    } else if (msgPath) {
      const article = msgPath.split("/").pop();
      res = await axios.get(
        `https://api.telegra.ph/getPage/${article}?return_content=true`
      );
      const { content } = res.data.result;
      markup = content.reduce(
        (string, node) => string + generateMarkupRemote(node),
        ""
      );
    } else if (fs.existsSync(letterPath)) {
      // Default: the letter written in SCROLL_MSG.txt at the project root
      markup = generateMarkupLocal(
        fs.readFileSync(letterPath, { encoding: "utf-8" })
      );
    }
    await setPic(pic);
    genIndex(markup);
  } catch (e) {
    throw new Error(e.message);
  }
};

if (process.argv[2] === "--local") setLocalData();
else if (process.argv[2] === "--remote") setRemoteData();
else console.log("Fetch mode not specified.");
