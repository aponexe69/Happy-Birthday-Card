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

// Placeholder fallback: when NAME or PIC is not configured, build with the
// bundled sample data instead of failing. Set NAME and PIC in the environment
// to replace these placeholders with the real recipient.
let useSamplePic = false;
if (!process.env.NAME) {
  console.warn('WARNING: NAME is not set. Using placeholder name "Friend".');
  process.env.NAME = "Friend";
}
if (!process.env.PIC) {
  console.warn("WARNING: PIC is not set. Using the bundled sample picture.");
  useSamplePic = true;
}

const picPath = process.env.PIC;
const msgPath = process.env.SCROLL_MSG;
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
    if (msgPath) {
      const article = msgPath.split("/").pop();
      res = await axios.get(
        `https://api.telegra.ph/getPage/${article}?return_content=true`
      );
      const { content } = res.data.result;
      markup = content.reduce(
        (string, node) => string + generateMarkupRemote(node),
        ""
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
