---
title: "Next.js Routing and Rendering, In Plain Simple Terms"
date: "2026-07-22"
description: "A clear, visual breakdown of Server Components, Client Components, Static Site Generation (SSG), and Dynamic Rendering without confusing terminology."
tags: ["Next.js","TypeScript","React"]
sections: ["frontend"]
cover: "/images/blog/next-js-routing-and-rendering-in-plain-simple-terms/fig-01.png"
---

I started learning Next.js this week. I’m writing this to lock in what I learned, and to share it in case it helps someone else starting the same journey. These are my own notes, turned into something readable. No fluff, just the core ideas with code you can actually try.

Let’s start from zero.

![](/images/blog/next-js-routing-and-rendering-in-plain-simple-terms/fig-01.png)

## What Next.js actually is

React is a library. It helps you build user interfaces, nothing more. It doesn’t tell you how to handle routing. It doesn’t tell you how to fetch data. It doesn’t tell you how to optimize your app for production. You have to figure all of that out yourself, or bring in extra tools.

Next.js is a framework built on top of React. It gives you routing, data fetching, rendering strategies, bundling, and optimization, all built in. You don’t install ten different packages to get a production ready app. Next.js already made those decisions for you. That’s really the whole pitch. React gives you the pieces. Next.js gives you the whole machine.

You create a new project with one command.

```bash
npx create-next-app@latest my-app
```

### File based routing

Next.js uses your folder structure as your routing system. No route config file, no manually registering paths. You just create folders, and the folder names become your URLs.

A few rules to remember. All your routes live inside the app folder. Every route needs a file named page.tsx, or page.js if you’re using plain JavaScript. Each folder represents one segment of the URL.

So if you create app/about/page.tsx, you now have a working /about route. Nothing else needed.

Nested routes work exactly the way you’d expect. A folder inside a folder becomes a nested path. app/dashboard/settings/page.tsx becomes /dashboard/settings.

### Dynamic routes

Sometimes your URL needs a variable part, like a product id. You create that using square brackets around a folder name.

```javascript
// app/products/[productId]/page.tsx

async function ProductDetails({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const productId = (await params).productId;

  return <div>Showing details for product {productId}</div>;
}

export default ProductDetails;
```

Now any URL like /products/12 or /products/99 gets handled by this same file. The productId value just changes based on what the user typed.

You can nest dynamic segments too. Something like /products/1/reviews/1 uses two dynamic folders stacked on top of each other, one for productId and one for reviewId.

### Catch all segments

Sometimes you don’t know how many segments a URL will have. Think of documentation sites, where a URL could be /docs/react, or /docs/react/hooks, or even deeper. For this, you create a folder with three dots inside brackets, like \[…slug\].

```javascript
// app/docs/[...slug]/page.tsx

async function Docs({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;

  if (slug.length === 2) {
    return <h1>Docs for {slug[0]}, topic {slug[1]}</h1>;
  } else if (slug.length === 1) {
    return <h1>Docs for {slug[0]}</h1>;
  }

  return <h1>All docs</h1>;
}

export default Docs;
```

One small detail worth knowing. If someone visits just /docs with nothing after it, this setup throws an error, because slug would be empty. If you want that to work too, wrap the folder in two sets of brackets instead of one, like \[\[…slug\]\]. That makes the segment optional.

### Layouts

A layout is UI shared across multiple pages. Think of a navbar or sidebar that shouldn’t be rebuilt every time you move between pages. You create this by exporting a component from layout.tsx. It receives a children prop, and Next.js fills that in with whatever page is currently active.

You can nest layouts too. Put a layout.tsx file inside any folder, and it wraps every page inside that folder, without affecting pages outside of it.

## Server components and client components

This is the part that actually changes how you think about React once you’re inside Next.js.

By default, every single component you write is a server component. It runs only on the server. It never gets shipped to the browser as JavaScript. That means it can directly read files, query a database, or call an API with a secret key, and none of that code or those secrets ever reach the user’s browser.

The tradeoff is that server components can’t use hooks like useState, and they can’t handle click events, since none of that exists once the code never runs in the browser in the first place.

If you need interactivity, you write a client component instead. You do this by adding “use client” at the very top of the file. Now this component runs on the client, and you get full access to hooks, event handlers, and browser only APIs like localStorage.

```javascript
// app/page.tsx (server component, default, no directive needed)

import LikeButton from "./LikeButton";

async function getPosts() {
  const res = await fetch("https://api.example.com/posts");
  return res.json();
}

export default async function Page() {
  const posts = await getPosts();

  return (
    <div>
      {posts.map((post: any) => (
        <div key={post.id}>
          <h2>{post.title}</h2>
          <LikeButton postId={post.id} />
        </div>
      ))}
    </div>
  );
}
```

```javascript
// app/LikeButton.tsx (client component, needs the directive)

"use client";

import { useState } from "react";

export default function LikeButton({ postId }: { postId: string }) {
  const [liked, setLiked] = useState(false);

  return (
    <button onClick={() => setLiked(!liked)}>
      {liked ? "Liked" : "Like"}
    </button>
  );
}
```

The page fetches its data directly on the server. No loading spinner needed just to show the initial content. The button needs actual interactivity, so it gets pulled out into its own small client component. Most of your app should stay server components. Only the interactive leaves at the edges become client components.

Now let’s talk about rendering strategies, since this is where most beginners get confused.

### Static rendering, also called SSG

Static rendering means Next.js builds the HTML once, at build time, before anyone even visits your site. Every user after that gets served the exact same pre built page. This is incredibly fast, since there’s no work happening on each request.

This is the default behavior in the App Router. If your page doesn’t depend on anything dynamic, like cookies or live request data, Next.js automatically renders it statically without you asking for it.

This is perfect for content that barely changes. Blog posts, marketing pages, documentation, product listings.

### Dynamic rendering, also called SSR

Dynamic rendering means the HTML gets built fresh, for every single request. This happens automatically the moment Next.js detects you’re using something that depends on the current request, like cookies, headers, or search parameters.

This makes sense for personalized content. A social feed, a dashboard tied to a specific logged in user, anything where the response genuinely needs to be different for each visitor.

If you want to force a route into this behavior manually, you can add this at the top of your page.

```typescript
export const dynamic = "force-dynamic";
```

### Incremental Static Regeneration, or ISR

This one sits in the middle. The page is static, like SSG, but it has an expiration timer attached. After a set number of seconds, Next.js quietly rebuilds the page in the background. The next visitor after that gets the fresh version. Everyone before that still got the fast, cached version.

This is great for something like a product page where the price might update occasionally, but you don’t want to pay the cost of rebuilding it on every single request the way SSR does.

### Streaming

Streaming solves a real problem with traditional server rendering. Normally, the server has to finish fetching everything before it can send back any HTML at all. If one part of your page is slow, the entire page waits for it.

Streaming, through the Suspense component, lets Next.js send the fast parts of the page immediately, and stream in the slower parts later, once they’re ready. The user sees something right away instead of staring at a blank screen.

```javascript
import { Suspense } from "react";

export default function Page() {
  return (
    <div>
      <h1>Dashboard</h1>
      <Suspense fallback={<p>Loading stats...</p>}>
        <SlowStatsSection />
      </Suspense>
    </div>
  );
}
```

The header shows up instantly. The slow section streams in whenever its data is ready, without blocking anything else on the page.

### Putting it all together

Routing in Next.js is just folders and files. Create a folder, add a page.tsx, you have a route. Add square brackets, you have a dynamic route. Add a layout.tsx, you have shared UI across pages.

Rendering in Next.js comes down to one real question. When does the HTML get built. Static rendering builds it once, ahead of time. Dynamic rendering builds it fresh, on every request. ISR builds it once and then quietly refreshes itself. Streaming lets the fast parts of a page show up before the slow parts are even done.

And underneath all of it sits the server and client component split. Server components handle data and logic, quietly, without shipping any extra code to the browser. Client components handle the parts your users actually click, type into, and interact with.

That’s everything I’ve learned this week, organized into something I can actually reread later. If you’re learning Next.js too, I’d love to know which one of these took you the longest to really get. For me it was dynamic versus static rendering. Drop your answer in the comments.
