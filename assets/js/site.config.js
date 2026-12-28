/* Single source of editable portfolio facts and settings. */
window.SITE_CONFIG = {
  siteName: "SH Developer",
  person: {
    name: "Sheikh Huzaifa",
    roles: ["Web Developer", "Web Designer", "Laravel Developer", "Front-End Developer"],
    email: "lfsm.sheikhhuzaifa122@gmail.com",
    whatsapp: "+92 342 2132629",
    whatsappDigits: "923422132629",
    location: { country: "Pakistan", city: "Karachi" },
    pitch: "I build responsive, modern websites and web applications with clean code, thoughtful design, and a focus on real business needs.",
    tagline: "Web designer & developer building fast, responsive, SEO-ready websites."
  },
  domain: "https://sheikh-huzaifa.vercel.app",
  formEndpoint: ["localhost", "127.0.0.1"].includes(window.location.hostname)
    ? "server/contact-handler.php"
    : "api/contact",
  stats: { experience: 3, projects: 100, satisfaction: 100 },
  skills: [
    { name: "Python", color: "#f4cf55" },
    { name: "React", color: "#58d4e8" },
    { name: "Laravel", color: "#ff7067" },
    { name: "PHP", color: "#8d9ee8" },
    { name: "JavaScript", color: "#f4cf55" },
    { name: "CSS", color: "#7b9dff" },
    { name: "HTML", color: "#ff906c" }
  ],
  services: [
    { id: "web-development", group: "Development", title: "Web Development", text: "Responsive business websites built around your goals, visitors, and day-to-day needs." },
    { id: "laravel-development", group: "Development", title: "Laravel Development", text: "Custom Laravel and PHP features for secure, maintainable websites and web applications." },
    { id: "front-end-development", group: "Development", title: "Front-End Development", text: "Fast, accessible interfaces made with HTML, CSS, JavaScript, and React." },
    { id: "website-design", group: "Website Design", title: "Website Design", text: "Clear page layouts that help people understand your business and take the next step." },
    { id: "responsive-design", group: "Website Design", title: "Responsive Design", text: "Carefully adapted layouts for phones, tablets, laptops, and large screens." },
    { id: "website-redesign", group: "Website Design", title: "Website Redesign", text: "A focused update to your existing website’s structure, visuals, and usability." }
  ],
  experience: [
    { company: "Technified Labs", title: "Web Developer", dates: "2024–2025", url: "https://www.technifiedlabs.com/", logo: "assets/images/work/technified.png" },
    { company: "Xtend Systems", title: "Web Developer", dates: "2025–Present", url: "https://xtendsystems.com/", logo: "assets/images/work/xtendsystems.png" }
  ],
  projects: [
    { title: "Business Website Development", category: "Web Development", image: "assets/images/project/img-1.jpg", alt: "Business website design and development project screenshot", url: "", tags: ["Responsive", "Web Development"] },
    { title: "Responsive Portfolio Website", category: "Website Design & Development", image: "assets/images/project/img-2.jpg", alt: "Responsive portfolio website project screenshot", url: "", tags: ["Website Design", "Responsive"] },
    { title: "Custom Web Application", category: "Web Development", image: "assets/images/project/img-3.jpg", alt: "Custom web application project screenshot", url: "", tags: ["Laravel", "Web Application"] }
  ],
  packages: [
    { id: "basic", name: "Basic", price: 120, description: "A professional one-page website for a small business or product launch.", pages: "1 page", products: "Up to 5", revisions: 2, features: ["1-page responsive website", "Up to 5 products with content added", "Contact form with email validation", "2 revision rounds"] },
    { id: "standard", name: "Standard", price: 150, description: "More room for your business, services, and products across three pages.", pages: "Up to 3 pages", products: "Up to 5", revisions: 3, featured: true, features: ["Up to 3 responsive pages", "Up to 5 products with content added", "Contact form with email validation", "3 revision rounds"] },
    { id: "premium", name: "Premium", price: 220, description: "A complete small-business website with product management and SEO setup.", pages: "Up to 5 pages", products: "Up to 10", revisions: 5, features: ["Up to 5 responsive pages", "Up to 10 products with content added", "Contact form with email validation", "On-page SEO setup and admin panel", "5 revision rounds"] }
  ],
  faqs: [
    { question: "How much does a website cost?", answer: "The one-time packages are $120 for Basic, $150 for Standard, and $220 for Premium. Domain, hosting, paid plugins, and work beyond the listed scope are quoted separately." },
    { question: "How long will my website take?", answer: "Delivery timing depends on the pages, features, and content for your project. We can agree on a schedule after discussing the scope." },
    { question: "Can you build a Laravel website or custom web application?", answer: "Yes. Laravel, PHP, JavaScript, Python, and React are among the technologies listed in my development skills." },
    { question: "Can you redesign my existing website?", answer: "Yes. Website redesign is one of my services. Share your current website and the changes you need to discuss the scope." },
    { question: "Will my website work on mobile and be SEO-ready?", answer: "The packages include responsive website pages. Premium also includes on-page SEO setup; search visibility depends on the site, content, and competition." },
    { question: "Can you help with a domain and hosting?", answer: "Domain and hosting are not included in the package prices. We can discuss what your project needs, and those costs are quoted separately." },
    { question: "How many revisions are included?", answer: "Basic includes 2 revision rounds, Standard includes 3, and Premium includes 5." },
    { question: "Do you provide support after launch?", answer: "Post-launch support can be discussed and quoted according to the work you need." },
    { question: "How do I start a project?", answer: "Choose a package or select Custom on the contact page, then share your goals, pages, features, and any project links." }
  ],
  socialUrls: {
    github: "https://github.com/SheikhHuzaifa20",
    linkedin: "https://pk.linkedin.com/in/sheikh-huzaifa-backend-developer",
    whatsapp: "https://wa.me/923422132629?text=Hello%20Sheikh%20Huzaifa%2C%20I%20would%20like%20to%20discuss%20a%20website%20project.",
    fiverr: ""
  },
  copyright: "© 2026 SH Developer. All rights reserved."
};
