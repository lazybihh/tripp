// Every content-editor field, merged in the order the admin editor and the website use.
import homeMeta from "./homeMeta.js";
import exploreMeta from "./exploreMeta.js";
import destinationsMeta from "./destinationsMeta.js";
import aboutMeta from "./aboutMeta.js";
import faqsMeta from "./faqsMeta.js";
import guidesMeta from "./guidesMeta.js";
import wishlistMeta from "./wishlistMeta.js";
import contactMeta from "./contactMeta.js";

const contentMeta = { ...homeMeta, ...exploreMeta, ...destinationsMeta, ...aboutMeta, ...faqsMeta, ...guidesMeta, ...wishlistMeta, ...contactMeta };

export default contentMeta;
