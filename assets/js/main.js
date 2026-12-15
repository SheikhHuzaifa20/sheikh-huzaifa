(function () {
  "use strict";

  const config = window.SITE_CONFIG || {};
  const person = config.person || {};
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) =>
    Array.from(root.querySelectorAll(selector));

  // Keep page content readable without JavaScript; animate only after it is ready.
  const crawler = /bot|crawler|spider|crawling|lighthouse/i.test(
    navigator.userAgent || "",
  );
  document.documentElement.classList.add("js");
  if (crawler) document.documentElement.classList.remove("js");
  const preload = $(".preloader");
  if (preload && !crawler) {
    const startOnce = (() => {
      let begun = false;
      return (callback) => {
        if (!begun) {
          begun = true;
          callback();
        }
      };
    })();
    let count = 0;
    const number = $(".preloader-value", preload);
    const started = performance.now();
    const timer = window.setInterval(() => {
      count = Math.min(100, count + 5);
      if (number) number.textContent = String(count).padStart(2, "0");
      if (count >= 100) window.clearInterval(timer);
    }, 45);
    const revealPage = () =>
      startOnce(() => {
        window.clearInterval(timer);
        if (number) number.textContent = "100";
        preload.classList.add("is-done");
        try {
          sessionStorage.setItem("sh-portfolio-loaded", "1");
        } catch (_) {
          /* private browsing */
        }
      });
    let alreadyLoaded = false;
    try {
      alreadyLoaded = sessionStorage.getItem("sh-portfolio-loaded") === "1";
    } catch (_) {
      /* private browsing */
    }
    window.setTimeout(
      revealPage,
      alreadyLoaded ? 120 : Math.max(450, 1200 - (performance.now() - started)),
    );
    window.addEventListener("pageshow", revealPage, { once: true });
  }

  // Optional progressive enhancement: Lenis and GSAP are not required for content or navigation.
  if (!reducedMotion && window.Lenis && window.gsap && window.ScrollTrigger) {
    try {
      const lenis = new window.Lenis({
        duration: 1.05,
        smoothWheel: true,
        wheelMultiplier: 0.9,
      });
      window.gsap.registerPlugin(window.ScrollTrigger);
      lenis.on("scroll", window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
      window.__shLenis = lenis;
    } catch (_) {
      /* Native scrolling remains available. */
    }
  }

  // Navigation: accessible mobile menu, header state, scroll progress and back-to-top.
  const menuButton = $(".menu-toggle");
  const nav = $(".primary-nav");
  const closeMenu = () => {
    if (!menuButton || !nav) return;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    nav.classList.remove("is-open");
    document.body.classList.remove("menu-open");
  };
  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") !== "true";
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute(
        "aria-label",
        open ? "Close navigation" : "Open navigation",
      );
      nav.classList.toggle("is-open", open);
      document.body.classList.toggle("menu-open", open);
    });
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
  }

  const header = $(".site-header");
  let previousY = window.scrollY;
  let scrollTicking = false;
  const onScroll = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      const y = window.scrollY;
      if (header) {
        header.classList.toggle("is-scrolled", y > 24);
        if (
          y > 240 &&
          y > previousY + 4 &&
          !document.body.classList.contains("menu-open")
        )
          header.classList.add("is-hidden");
        else if (y < previousY - 4 || y < 100)
          header.classList.remove("is-hidden");
      }
      previousY = y;
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, y / scrollable) : 0;
      const progressBar = $(".scroll-progress span");
      if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
      scrollTicking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const backTop = $(".back-top");
  if (backTop) {
    backTop.addEventListener("click", (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
    });
    window.addEventListener(
      "scroll",
      () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? window.scrollY / max : 0;
        const ring = $("circle", backTop);
        if (ring) ring.style.strokeDashoffset = String(126 * (1 - progress));
      },
      { passive: true },
    );
  }

  // Reveal sections and animate the three factual counters only once.
  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -35px 0px" },
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  } else revealItems.forEach((item) => item.classList.add("is-visible"));

  const counters = $$("[data-count]");
  const animateCounter = (element) => {
    const target = Number(element.dataset.count) || 0;
    const suffix = element.dataset.suffix ?? "+";
    const pad = Number(element.dataset.pad) || 0;
    const format = (value) => `${String(value).padStart(pad, "0")}${suffix}`;
    if (reducedMotion) {
      element.textContent = format(target);
      return;
    }
    const start = performance.now();
    const duration = 1150;
    const frame = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      element.textContent = format(Math.round(target * eased));
      if (p < 1) window.requestAnimationFrame(frame);
    };
    window.requestAnimationFrame(frame);
  };
  if ("IntersectionObserver" in window) {
    const counterObserver = new IntersectionObserver(
      (entries, observer) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.5 },
    );
    counters.forEach((counter) => counterObserver.observe(counter));
  } else counters.forEach(animateCounter);

  // The tabs reveal the matching group and work with keyboard arrow navigation.
  const tabs = $$("[data-service-tab]");
  const serviceCards = $$(".service-card[data-group]");
  const activateTab = (tab, focus = false) => {
    tabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
      item.setAttribute("tabindex", active ? "0" : "-1");
    });
    serviceCards.forEach((card) => {
      card.hidden = card.dataset.group !== tab.dataset.serviceTab;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
        return;
      event.preventDefault();
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? tabs.length - 1
            : (index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) %
              tabs.length;
      activateTab(tabs[next], true);
    });
  });
  if (tabs.length)
    activateTab(
      tabs.find((tab) => tab.getAttribute("aria-pressed") === "true") ||
        tabs[0],
    );

  // Hover spotlight, desktop cursor, and restrained magnetic buttons.
  if (!isTouch) {
    const dot = $(".cursor-dot");
    const ring = $(".cursor-ring");
    let pointerFrame = 0;
    window.addEventListener(
      "pointermove",
      (event) => {
        if (pointerFrame) return;
        pointerFrame = window.requestAnimationFrame(() => {
          if (dot) {
            dot.style.opacity = "1";
            dot.style.transform = `translate3d(${event.clientX - 2}px, ${event.clientY - 2}px, 0)`;
          }
          if (ring) {
            ring.style.opacity = "1";
            ring.style.transform = `translate3d(${event.clientX - 23}px, ${event.clientY - 23}px, 0)`;
          }
          pointerFrame = 0;
        });
      },
      { passive: true },
    );
    $$("[data-cursor]").forEach((target) => {
      target.addEventListener(
        "pointerenter",
        () => ring && ring.classList.add("is-view"),
      );
      target.addEventListener(
        "pointerleave",
        () => ring && ring.classList.remove("is-view"),
      );
    });
    $$(".glass-card").forEach((card) =>
      card.addEventListener(
        "pointermove",
        (event) => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty(
            "--pointer-x",
            `${event.clientX - rect.left}px`,
          );
          card.style.setProperty(
            "--pointer-y",
            `${event.clientY - rect.top}px`,
          );
        },
        { passive: true },
      ),
    );
    $$(".magnetic").forEach((button) => {
      button.addEventListener("pointermove", (event) => {
        const rect = button.getBoundingClientRect();
        const x = (event.clientX - rect.left - rect.width / 2) * 0.08;
        const y = (event.clientY - rect.top - rect.height / 2) * 0.1;
        button.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
      button.addEventListener("pointerleave", () => {
        button.style.transform = "";
      });
    });
  }

  // Rotating role label uses the factual roles listed in the single config.
  const role = $("[data-role-rotator]");
  if (
    role &&
    Array.isArray(person.roles) &&
    person.roles.length > 1 &&
    !reducedMotion
  ) {
    let roleIndex = 0;
    window.setInterval(() => {
      role.classList.add("is-changing");
      window.setTimeout(() => {
        roleIndex = (roleIndex + 1) % person.roles.length;
        role.textContent = person.roles[roleIndex];
        role.classList.remove("is-changing");
      }, 220);
    }, 3200);
  }

  // Keep social links without configured profile URLs inert and accessible.
  $$("[data-social]").forEach((link) => {
    const key = link.dataset.social;
    const url = config.socialUrls && config.socialUrls[key];
    if (url && !url.includes("[")) {
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    } else {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
      link.setAttribute("title", "Add this profile URL in site.config.js");
      link.tabIndex = -1;
    }
  });

  // Contact helpers, package prefill, and a real endpoint / honest email + WhatsApp fallback.
  const email = person.email || "lfsm.sheikhhuzaifa122@gmail.com";
  const copyButton = $("[data-copy-email]");
  if (copyButton)
    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(email);
        copyButton.textContent = "Copied";
      } catch (_) {
        const temp = document.createElement("textarea");
        temp.value = email;
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        const copied = document.execCommand("copy");
        temp.remove();
        copyButton.textContent = copied ? "Copied" : "Copy email";
      }
      window.setTimeout(() => {
        copyButton.textContent = "Copy";
      }, 1800);
    });

  const form = $("#contact-form");
  if (form) {
    const fields = {
      name: $("#contact-name", form),
      email: $("#contact-email", form),
      package: $("#contact-package", form),
      message: $("#contact-message", form),
    };
    const status = $("#form-status", form);
    const submit = $(".submit-button", form);
    const messageCount = $("#message-count", form);
    const params = new URLSearchParams(window.location.search);
    const packageValue = params.get("package");
    const serviceValue = params.get("service");
    if (packageValue && fields.package) {
      const match = Array.from(fields.package.options).find(
        (option) => option.value.toLowerCase() === packageValue.toLowerCase(),
      );
      if (match) fields.package.value = match.value;
    } else if (serviceValue && fields.message)
      fields.message.value = `I am interested in ${serviceValue}. `;
    if (fields.message && messageCount) {
      const updateCount = () => {
        messageCount.textContent = `${fields.message.value.length} / 1200`;
      };
      fields.message.addEventListener("input", updateCount);
      updateCount();
    }

    const setFieldError = (key, message) => {
      const input = fields[key];
      if (!input) return;
      input.closest(".field")?.classList.toggle("is-invalid", Boolean(message));
      const error = $(`#${key}-error`, form);
      if (error) error.textContent = message || "";
      input.setAttribute("aria-invalid", String(Boolean(message)));
    };
    Object.entries(fields).forEach(
      ([key, input]) =>
        input && input.addEventListener("input", () => setFieldError(key, "")),
    );
    const validate = () => {
      const errors = [];
      if (!fields.name.value.trim() || fields.name.value.trim().length < 2) {
        setFieldError(
          "name",
          "Please enter your name (at least 2 characters).",
        );
        errors.push(fields.name);
      }
      if (
        !fields.email.value.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.value.trim())
      ) {
        setFieldError("email", "Enter a valid email address so I can reply.");
        errors.push(fields.email);
      }
      if (!fields.package.value) {
        setFieldError("package", "Select a package or Custom project.");
        errors.push(fields.package);
      }
      if (
        !fields.message.value.trim() ||
        fields.message.value.trim().length < 10
      ) {
        setFieldError(
          "message",
          "Please share at least 10 characters about your project.",
        );
        errors.push(fields.message);
      }
      if (errors.length) errors[0].focus();
      return errors.length === 0;
    };
    const showStatus = (message, type = "success", links = []) => {
      status.hidden = false;
      status.classList.toggle("is-error", type === "error");
      status.replaceChildren(document.createTextNode(message));
      links.forEach(({ href, label }) => {
        const link = document.createElement("a");
        link.href = href;
        link.textContent = label;
        if (href.startsWith("https://")) {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        }
        status.appendChild(link);
      });
      status.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "nearest",
      });
    };
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (submit.disabled) return;
      if (!validate()) {
        showStatus(
          "Please correct the highlighted fields and try again.",
          "error",
        );
        return;
      }
      const honeypot = $("#contact-verify-field", form);
      if (honeypot && honeypot.value) {
        showStatus("Please reload the contact form and try again.", "error");
        return;
      }

      const data = Object.fromEntries(new FormData(form).entries());
      submit.classList.remove("is-sent");
      const subject = "Sheikh Huzaifa Portfolio - Contact Inquiry";
      const body = [
        `Name: ${data.name}`,
        `Email: ${data.email}`,
        `Phone/WhatsApp: ${data.phone || "Not provided"}`,
        `Package: ${data.package}`,
        "",
        "Project details:",
        data.message,
      ].join("\n");
      const gmailDraft = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const waMessage = `Hello Sheikh Huzaifa, I submitted a project inquiry.\n\n${body}`;
      const waLink = `https://wa.me/${person.whatsappDigits || "923422132629"}?text=${encodeURIComponent(waMessage)}`;
      submit.disabled = true;
      submit.classList.add("is-loading");
      submit.setAttribute("aria-busy", "true");
      const label = $(".button-label", submit);
      if (label) label.textContent = "Sending...";
      status.hidden = true;
      try {
        if (config.formEndpoint) {
          const response = await fetch(config.formEndpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify(data),
            credentials: "same-origin",
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok)
            throw new Error(
              result.message ||
                "The email service could not accept the message.",
            );
          if (result.success === false)
            throw new Error(result.message || "Please try again in a moment.");
          submit.classList.remove("is-loading");
          submit.classList.add("is-sent");
          if (label) label.textContent = "Sent";
          const confirmation =
            result.clientThankYouSent === false
              ? "Your inquiry reached my inbox. I’ll get back to you as soon as possible."
              : "Thanks for contacting Sheikh Huzaifa. Your inquiry was sent successfully, and I’ll get back to you as soon as possible.";
          showStatus(
            confirmation,
            "success",
            result.whatsappNotified
              ? []
              : [
                  {
                    href: waLink,
                    label: "And Response details sent on WhatsApp",
                  },
                ],
          );
          form.reset();
          if (messageCount) messageCount.textContent = "0 / 1200";
        } else {
          submit.classList.remove("is-loading");
          if (label) label.textContent = "Continue to email";
          showStatus(
            "Your message is ready with the details above. Choose email to send it, or WhatsApp to open a chat. This static site cannot deliver email until a form endpoint is configured.",
            "error",
            [
              { href: gmailDraft, label: "Open Gmail draft" },
              { href: waLink, label: "Open WhatsApp" },
            ],
          );
        }
      } catch (error) {
        showStatus(
          `${error.message} You can still send your details directly:`,
          "error",
          [
            { href: gmailDraft, label: "Open Gmail draft" },
            { href: waLink, label: "Open WhatsApp" },
          ],
        );
      } finally {
        submit.classList.remove("is-loading");
        submit.removeAttribute("aria-busy");
        submit.disabled = false;
        if (!submit.classList.contains("is-sent") && label)
          label.textContent = "Send Message";
      }
    });
  }

  // A short branded curtain for regular same-site page changes only.
  const curtain = $(".page-curtain");
  if (curtain && !reducedMotion) {
    $$('a[href$=".html"], a[href*=".html?"]').forEach((link) =>
      link.addEventListener("click", (event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          link.target === "_blank"
        )
          return;
        const target = new URL(link.href, window.location.href);
        if (
          target.origin !== window.location.origin ||
          target.pathname === window.location.pathname
        )
          return;
        event.preventDefault();
        curtain.classList.add("is-leaving");
        window.setTimeout(() => {
          window.location.href = target.href;
        }, 360);
      }),
    );
  }

  // Load optional motion libraries after the page has initialized, so a CDN outage
  // can never delay the portfolio, contact form, or its local feedback states.
  if (!reducedMotion && !crawler) {
    const loadScript = (src) =>
      new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = src;
        script.async = true;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    loadScript("https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js")
      .then(() =>
        loadScript(
          "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js",
        ),
      )
      .then(() =>
        loadScript(
          "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js",
        ),
      )
      .then(() => {
        if (
          !window.Lenis ||
          !window.gsap ||
          !window.ScrollTrigger ||
          window.__shLenis
        )
          return;
        const lenis = new window.Lenis({
          duration: 1.05,
          smoothWheel: true,
          wheelMultiplier: 0.9,
        });
        window.gsap.registerPlugin(window.ScrollTrigger);
        lenis.on("scroll", window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => lenis.raf(time * 1000));
        window.gsap.ticker.lagSmoothing(0);
        window.__shLenis = lenis;
      })
      .catch(() => {
        /* Native scroll and IntersectionObserver remain the fallback. */
      });
  }
})();
