import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  icons,
  cats,
  names,
  photos,
  groups,
  events,
  reviews,
  flavours,
  sizes,
} from "./catalog";
import { businessNumber, instagramURL, prices, boxPrices, oldPrices } from "./config";
import "./style.css";
import Walk from "./Walk";
import "./tour.css";
const link = (text) =>
  "https://wa.me/" + businessNumber + "?text=" + encodeURIComponent(text);
const label = (item) => names[item.i] || "Custom box";
const toggle = (list, i) =>
  list.includes(i) ? list.filter((x) => x !== i) : [...list, i];
function Icon({ name }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={icons[name]} />
    </svg>
  );
}
function Photo({ id }) {
  return <img loading="lazy" src={id + ".jpg"} alt="" />;
}
function Visual({ i }) {
  return i < 2 ? (
    <div className={"sprite s" + i} />
  ) : (
    <Photo id={photos[i] || "build"} />
  );
}
function useSaved(key) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [value, key]);
  return [value, set];
}
function Price({i}) {
  const sale=oldPrices[i]>prices[i];
  return <div className="offer-price">
    {sale && <del>₹{oldPrices[i]}</del>}
    <strong>₹{prices[i]}</strong>
    {sale && <span>Offer</span>}
  </div>
}
function Card({ i, selected, onSave, detail, add }) {
  return (
    <article>
      <button
        className="photo"
        onClick={() => detail(i)}
        aria-label={"View " + names[i]}
      >
        <Visual i={i} />
      </button>
      <button
        className="save"
        aria-label={"Save " + names[i]}
        aria-pressed={selected}
        onClick={() => onSave(i)}
      >
        <Icon name="heart" />
      </button>
      <h3>{names[i]}</h3><Price i={i}/>
      <button className="btn" onClick={() => (i === 4 ? detail(i) : add(i))}>
        <Icon name="bag" /> {i === 4 ? "Personalise" : "Add to Cart"}
      </button>
    </article>
  );
}
function Popup({ title, close, children }) {
  const ref = useRef();
  useLayoutEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (
          e.target === ref.current &&
          e.clientX < ref.current.getBoundingClientRect().left
        )
          close();
      }}
    >
      <div className="bar">
        <h3 id="title">{title}</h3>
        <button onClick={close} aria-label="Close">
          ×
        </button>
      </div>
      <div id="body">{children}</div>
    </dialog>
  );
}
function App() {
  const [fav, setFav] = useSaved("cnFav"),
    [savedCart, setCart] = useSaved("cnCart");
  const cart = savedCart.map(item=>({...item,price:prices[item.i]??item.price}));
  const [page, setPage] = useState(""),
    [menu, setMenu] = useState(false),
    [slide, setSlide] = useState(0);
  const [size, setSize] = useState(1),
    [chosen, setChosen] = useState([0]),
    [message, setMessage] = useState("");
  const [cat, setCat] = useState(-1),
    [query, setQuery] = useState(""),
    [index, setIndex] = useState(0);
  const close = () => setPage(""),
    wish = () => setPage("Wishlist"),
    bag = () => setPage("Your cart");
  function shop(c = -1) {
    setCat(c);
    setQuery("");
    setPage("Shop chocolates");
  }
  function detail(i) {
    setIndex(i);
    setPage(names[i]);
  }
  function occasion(i) {
    setIndex(i);
    setPage(events[i]);
  }
  function change(j, d) {
    setCart((old) =>
      old
        .map((a, k) => (j === k ? { ...a, qty: a.qty + d } : a))
        .filter((a) => a.qty > 0),
    );
  }
  function add(i, note = "", price = prices[i]) {
    const j = cart.findIndex(
      (a) => a.i === i && a.note === note && a.price === price,
    );
    if (j < 0) setCart([...cart, { i, note, price, qty: 1 }]);
    else change(j, 1);
    bag();
  }
  function customise() {
    if (!chosen.length) return alert("Choose at least one flavour.");
    add(
      8,
      [
        sizes[size] + " pieces",
        flavours.filter((_, i) => chosen.includes(i)).join(", "),
        message.trim(),
      ]
        .filter(Boolean)
        .join(" · "),
      boxPrices[size],
    );
  }
  const total = cart.reduce((s, a) => s + a.price * a.qty, 0);
  const order = link(
    cart.length
      ? [
          "Hi Choco Nest! Please confirm this order:",
          ...cart.map(
            (a) =>
              a.qty +
              " × " +
              label(a) +
              (a.note ? " (" + a.note + ")" : "") +
              " — ₹" +
              a.price * a.qty,
          ),
          "Subtotal: ₹" + total,
          "Please confirm delivery charges and availability.",
        ].join("\n")
      : "Hi Choco Nest! I would like to order personalised chocolates.",
  );
  const card = (i) => (
    <Card
      key={i}
      i={i}
      selected={fav.includes(i)}
      onSave={(i) => setFav(toggle(fav, i))}
      detail={detail}
      add={add}
    />
  );
  const results = names
    .map((_, i) => i)
    .filter(
      (i) =>
        (cat < 0 || i % 4 === cat) &&
        (names[i] + " " + cats[i % 4])
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    );
  useLayoutEffect(() => {
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            obs.unobserve(e.target);
          }
        }),
      { threshold: 0.04 },
    );
    document
      .querySelectorAll("main section,main .grid>*,#gallery button,.why div")
      .forEach((el) => {
        el.classList.add("reveal");
        if (el.tagName !== "SECTION")
          el.style.transitionDelay =
            Array.from(el.parentNode.children).indexOf(el) * 95 + "ms";
        obs.observe(el);
      });
    if (location.hash)
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: "instant" });
    return () => obs.disconnect();
  }, []);
  function popup() {
    if (page === "Wishlist")
      return fav.length ? (
        <div className="grid">{fav.map(card)}</div>
      ) : (
        <>
          Save your favourites with the heart icon.
          <br />
          <button className="btn" onClick={() => shop()}>
            Browse chocolates
          </button>
        </>
      );
    if (page === "Choco Nest") return <Photo id={"g" + index} />;
    if (page === "Shop chocolates")
      return (
        <>
          <input
            autoFocus
            type="search"
            placeholder="Search chocolates"
            aria-label="Search chocolates"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            aria-label="Category"
            value={cat}
            onChange={(e) => setCat(+e.target.value)}
          >
            {["All categories", ...cats].map((v, i) => (
              <option key={v} value={i - 1}>
                {v}
              </option>
            ))}
          </select>
          <div className="grid" id="results">
            {results.length
              ? results.map(card)
              : "No matches. Try another flavour or category."}
          </div>
        </>
      );
    if (events.includes(page))
      return (
        <>
          <div className="grid">{groups[index].map(card)}</div>
          <a className="btn" onClick={close} href="#build">
            Build your own box
          </a>
        </>
      );
    if (names.includes(page))
      return (
        <div className="detail">
          <img
            src={"/collection/" + index + ".webp"}
            alt={names[index]}
            style={{ aspectRatio: "auto", borderRadius: 12 }}
          />
          <Price i={index}/>
          <form
            id="item"
            onSubmit={(e) => {
              e.preventDefault();
              const v = e.target.elements[0].value.trim();
              if (index === 4 && !v) return alert("Enter a name");
              add(index, v);
            }}
          >
            <label>
              {index === 4 ? "Name on chocolate" : "Gift message (optional)"}
              <input required={index === 4} maxLength={index === 4 ? 12 : 90} />
            </label>
            <button className="btn">Add to Cart</button>
          </form>
        </div>
      );
    return cart.length ? (
      <>
        {cart.map((a, j) => (
          <div className="cart" key={j}>
            <div>
              <Visual i={a.i} />
            </div>
            <div>
              <strong>{label(a)}</strong>
              <br />
              {a.note}
              <div className="qty">
                <button aria-label="Decrease" onClick={() => change(j, -1)}>
                  −
                </button>
                {a.qty}
                <button aria-label="Increase" onClick={() => change(j, 1)}>
                  +
                </button>
                <button onClick={() => change(j, -a.qty)}>Remove</button>
              </div>
            </div>
            <b>₹{a.price * a.qty}</b>
          </div>
        ))}
        <h3>Subtotal &nbsp; ₹{total}</h3>
        <p>
          Delivery charges confirmed on WhatsApp.{" "}
          {businessNumber
            ? "Review and send your order."
            : "Choose Choco Nest as the recipient, then send your order."}
        </p>
        <a className="btn green" target="_blank" rel="noopener" href={order}>
          Order on WhatsApp ↗
        </a>{" "}
        <button className="btn line" onClick={close}>
          Continue shopping
        </button>
      </>
    ) : (
      <>
        Your cart is empty.
        <br />
        <button className="btn" onClick={() => shop()}>
          Shop Now
        </button>
      </>
    );
  }
  return (
    <>
      <header
        onClick={(e) => {
          if (!e.target.closest("#menu")) setMenu(false);
        }}
      >
        <a href="#home">
          <span className="wordmark">Choco Nest</span>
        </a>
        <nav className={menu ? "open" : ""}>
          <a href="#home">Boutique</a>
          <button onClick={() => shop()}>Shop</button>
          <a href="#build">Customise</a>
          <a href="#story">Our Story</a>
          <a href="#contact">Contact</a>
        </nav>
        <div className="tools">
          <button aria-label="Search" onClick={() => shop(-1, true)}>
            <Icon name="search" />
          </button>
          <button aria-label="Wishlist" onClick={() => wish()}>
            <span>
              <Icon name="heart" />
            </span>
            <b id="wc">{fav.length}</b>
          </button>
          <button aria-label="Cart" onClick={() => bag()}>
            <span>
              <Icon name="bag" />
            </span>
            <b id="bc">{cart.reduce((s, a) => s + a.qty, 0)}</b>
          </button>
          <button aria-label="Menu" id="menu" onClick={() => setMenu(!menu)}>
            <Icon name="menu" />
          </button>
        </div>
      </header>
      <main id="home">
        <Walk shop={shop} detail={detail} />
        <section id="build" className="split">
          <img
            loading="lazy"
            src="boutique6.webp"
            alt="Choco Nest bespoke counter"
          />
          <div>
            <h2>
              Build Your Own
              <br />
              <em>Chocolate Box</em>
            </h2>
            <h3>① &nbsp; Choose your box size</h3>
            <div className="row" id="sizes">
              {sizes.map((n, i) => (
                <button
                  key={n}
                  aria-pressed={size === i}
                  onClick={() => setSize(i)}
                >
                  {n} pieces
                </button>
              ))}
            </div>
            <h3>② &nbsp; Pick your flavours</h3>
            <div id="flavours" className="row">
              {flavours.map((n, i) => (
                <button
                  key={n}
                  aria-pressed={chosen.includes(i)}
                  onClick={() => setChosen(toggle(chosen, i))}
                >
                  <span />
                  {n}
                </button>
              ))}
            </div>
            <h3>③ &nbsp; Personalised message</h3>
            <input
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              aria-label="Personalised message"
              maxLength="90"
              placeholder="Happy Birthday, Varsha!"
            />
            <button id="custom" className="btn" onClick={customise}>
              Add to Cart · ₹{boxPrices[size]}
            </button>
          </div>
        </section>
        <section id="shop">
          <h2>
            Shop by <em>Category</em>
          </h2>
          <div className="grid" id="cats">
            {cats.map((c, i) => (
              <button key={c} onClick={() => shop(i)}>
                <Photo id={"c" + i} />
                {c} <em>→</em>
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => shop()}>
            View All Chocolates &nbsp; →
          </button>
        </section>
        <section className="pink">
          <h2>
            Best <em>Sellers</em>
          </h2>
          <div className="grid" id="best">
            {[0, 1, 2, 3].map(card)}
          </div>
        </section>
        <section>
          <h2>
            Shop by <em>Occasion</em>
          </h2>
          <div id="events" className="grid">
            {events.map((c, i) => (
              <button key={c} onClick={() => occasion(i)}>
                <Photo id={"o" + i} />
                {c} <em>→</em>
              </button>
            ))}
          </div>
        </section>
        <section className="pink">
          <h2>
            Why Choose <em>Choco Nest?</em>
          </h2>
          <div className="why">
            <img src="why.jpg" loading="lazy" alt="Six handmade chocolates" />
            <div>
              <h3>Handmade Chocolates</h3>Made by hand in small batches.
            </div>
            <div>
              <h3>Customisation</h3>Choose your flavours and add a name.
            </div>
            <div>
              <h3>Premium Ingredients</h3>Rich cocoa, nuts and real fruit.
            </div>
            <div>
              <h3>Beautiful Packaging</h3>Tied with a bow, ready to gift.
            </div>
          </div>
        </section>
        <section>
          <h2>
            Customer <em>Reviews</em>
          </h2>
          <div className="grid" id="reviews">
            {reviews.map((t, i) => (
              <article key={t}>
                <Photo id={"r" + i} />
                <div>★★★★★</div>“{t}”
                <h3>{["Ananya R.", "Arjun K.", "Meera S."][i]}</h3>
              </article>
            ))}
          </div>
          <p className="note">Sample reviews and illustrative photos</p>
        </section>
        <section className="split pink" id="story">
          <div>
            <small>Behind Choco Nest</small>
            <h2>
              Our <em>Story</em>
            </h2>
            <p>
              It started with a birthday gift and a name spelled out in
              chocolate.
            </p>
            <p>
              Today, we make each batch by hand, from pouring the chocolate into
              moulds to tying the last ribbon on your box.
            </p>
            <hr />
            <h3>Meet the Founder</h3>
            <i>
              “I’m Ananya, the maker behind Choco Nest. My favourite part is
              adding the little details that make a gift feel like yours.”
            </i>
            <p className="note">Sample founder profile, story and portrait</p>
          </div>
          <img
            loading="lazy"
            src="story.jpg"
            alt="Illustration of the maker and chocolate preparation"
          />
        </section>
        <section>
          <h2>
            Choco Nest on <em>Instagram</em>{" "}
            <span className="handle">@choco_nestofficial</span>
          </h2>
          <div id="gallery">
            {[0, 1, 2, 3, 4].map((i) => (
              <button
                key={i}
                aria-label={"View gift photo " + (i + 1)}
                onClick={() => {
                  setIndex(i);
                  setPage("Choco Nest");
                }}
              >
                <Photo id={"g" + i} />
              </button>
            ))}
          </div>
          <div id="follow">
            {instagramURL ? (
              <a
                className="btn"
                href={instagramURL}
                target="_blank"
                rel="noopener"
              >
                Follow Us · @choco_nestofficial ↗
              </a>
            ) : (
              <a className="btn" href="#contact">
                Enquire about gifts →
              </a>
            )}
          </div>
        </section>
        <section className="split pink" id="contact">
          <div>
            <small>Contact us</small>
            <h2>
              Let’s Talk <em>Chocolate</em>
            </h2>
            <p>Tell us your occasion, flavours and gift message.</p>
            <a
              className="btn green"
              id="order"
              href={order}
              target="_blank"
              rel="noopener"
            >
              Order on WhatsApp ↗
            </a>
          </div>
          <img loading="lazy" src="contact.jpg" alt="Choco Nest gift boxes" />
        </section>
      </main>
      <footer>
        <div className="grid">
          <a href="#home">
            <img src="logo.png" alt="Choco Nest" />
          </a>
          <div>
            <h3>Quick Links</h3>
            <a href="#home">Home</a>
            <button onClick={() => shop()}>Shop All</button>
            <a href="#build">Customise a Box</a>
            <a href="#story">Our Story</a>
          </div>
          <div id="occasionLinks">
            <h3>Shop by Occasion</h3>
            {events.map((c, i) => (
              <button key={c} onClick={() => occasion(i)}>
                {c}
              </button>
            ))}
          </div>
          <div>
            <h3>Contact Us</h3>
            <a href="#contact">WhatsApp ordering</a>
            <a href="#gallery">Photo gallery</a>
            <a href={instagramURL} target="_blank" rel="noopener">
              Instagram · @choco_nestofficial
            </a>
            <button onClick={() => wish()}>My wishlist</button>
          </div>
        </div>
        <hr />© 2026 Choco Nest. All rights reserved.
      </footer>
      {page && (
        <Popup key={page} title={page} close={close}>
          {popup()}
        </Popup>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
