---
title: "Next.js Routing Deep Dive: Parallel Routes & Intercepting Routes"
date: "2026-07-23"
description: "Mastering advanced routing mechanisms in Next.js: building modal workflows, contextual routing slots, and multi-view layouts without losing URL integrity."
tags: ["Next.js","React","Routing"]
sections: ["frontend"]
cover: "/images/blog/next-js-routing-deep-dive-parallel-routes-intercepting-routes/fig-01.png"
---

This is my second learning Next.js. Article one covered file based routing, the folders and brackets that decide your URLs. It also covered rendering, when the HTML actually gets built. This was about single pages, one URL, one piece of content. This article breaks that assumption. What happens when one URL needs to show more than one thing at once, or show something different depending on how the user got there.

Let’s build this up slowly, the same way I had to learn it.

![](/images/blog/next-js-routing-deep-dive-parallel-routes-intercepting-routes/fig-01.png)

### What problem are we actually solving

Imagine a dashboard. It has a section for users, a section for revenue, and a section for notifications. All three live on the same page, at the same time.

So here’s the question worth sitting with for a second. One route usually means one page.tsx, one piece of content. How do you show three independent sections on that same single page, each with its own loading state, its own error handling, its own data, without turning your code into one giant tangled component?

This is exactly the gap parallel routes were built to fill.

### What parallel routes actually are

A parallel route lets you render more than one page at once, inside the same layout. Picture a wall with three TV screens mounted on it. Each screen plays something different. But all three are still part of the same wall, controlled by the same remote.

Next.js calls each screen a slot. You create one by naming a folder with an @ symbol in front of it, like @users, @revenue, or @notifications. Each slot automatically becomes a prop inside your layout.tsx file, so your layout can place each one wherever you want.

```javascript
// app/dashboard/layout.tsx

export default function DashboardLayout({
  children,
  users,
  revenue,
  notifications,
}: {
  children: React.ReactNode;
  users: React.ReactNode;
  revenue: React.ReactNode;
  notifications: React.ReactNode;
}) {
  return (
    <div className="dashboard">
      {children}
      <div className="grid">
        {users}
        {revenue}
        {notifications}
      </div>
    </div>
  );
}
```

Here’s the actual payoff, stated plainly. If the revenue section is slow, it doesn’t hold up the notifications section. Each slot loads on its own timeline, fails on its own timeline, refreshes on its own timeline. That’s the benefit.

But nothing here is free, so let’s name the cost too. Every extra slot is one more independent piece Next.js has to manage, one more loading file, one more error file, one more thing that can silently go missing if you forget to set it up. A three slot dashboard is genuinely more moving parts than a single page.tsx file. You’re trading simplicity for independence. Whether that trade is worth it depends on whether your dashboard sections truly are independent, or whether you’re just adding complexity for a page that would have been fine as one component.

### What happens when a slot has nothing to show

This is where a real design decision hides. What should Next.js do if the user lands somewhere, and one of your slots genuinely has nothing matching that URL?

If the user got there by clicking a link inside your app, Next.js just keeps showing whatever was already sitting in that slot. Nothing breaks. But if the user reloads the page directly, Next.js has no memory of what was there a moment ago. It needs something to show immediately. This is where a file called default.tsx comes in, sitting inside the slot folder as a fallback. Skip this file, and a direct page reload throws a 404 for that slot. This is a small detail, but it’s exactly the kind of thing that looks fine in local testing and breaks the first time a real user refreshes the page.

### A quick real use case, conditional routes

Say you want a dashboard for logged in users, and a login screen for everyone else, on the exact same URL. Parallel routes let you build this cleanly. Two slots, decided by whether the user is authenticated, instead of one component full of scattered if statements. Same URL, two completely different experiences, and the decision logic stays in one clear place instead of spreading through your JSX.

Now let’s move to the second half of this topic, and it starts with a question you’ve probably already asked without realizing it.

Have you ever clicked a photo on Instagram, and had it open in a modal, right on top of the page you were already scrolling. But if you copied that exact URL into a new tab, it loaded as its own full page instead, no modal at all.

That behavior has a name, and it’s called an intercepting route.

### What intercepting routes actually are

An intercepting route lets you load a different route, while keeping the user inside their current context. Instead of sending them away to a brand new page, it quietly loads that content on top of what they’re already looking at.

You build this with a folder named using a dot inside parentheses, like (.)photo, placed next to the route you’re intercepting. There are four versions of this convention, and each one tells Next.js how many folder levels up to look. One dot means the same level. Two dots means one level above. Two dots twice means two levels above. Three dots means start from the root app folder.

```bash
app/
  feed/
    page.tsx
    photo/
      [id]/
        page.tsx           <- full page version
    (.)photo/
      [id]/
        page.tsx           <- modal version, intercepts the click
```

When someone clicks a photo while browsing the feed, Next.js quietly renders the modal version instead of navigating away. Paste that same photo’s URL into a new tab, and Next.js skips the interception entirely, since there’s no feed page left to stay inside of. Same content, two different presentations, decided entirely by how the user arrived.

### Why combine parallel routes with intercepting routes

On their own, intercepting routes swap in different content for the same URL depending on context. Parallel routes render multiple things at once inside one layout. Put them together, and you get shareable modals. A photo opens as a modal when clicked from inside the feed, with the feed still visible behind it. The exact same URL, opened directly, loads as a full standalone page. One URL, two presentations, and the choice depends entirely on the path the user took to get there.

### What goes wrong when this is set up carelessly

It’s worth being honest about the sharp edges here, since this pattern looks simple in a diagram and gets messy in practice.

The most common mistake is forgetting the default.tsx fallback in a parallel slot, then being confused later when a direct page reload throws a 404 that never showed up during normal clicking around. The second common mistake is getting the dot convention wrong, using (.) when the routes are actually one folder level apart, which quietly breaks the interception without throwing any obvious error, it just silently falls back to full page navigation instead of the modal. The third, and probably the trickiest, is forgetting that the full page version and the modal version are still two separate page.tsx files. If you update the content in one and forget the other, you end up with a modal and a full page that quietly disagree with each other, showing slightly different data or layout depending on which route the user landed on.

None of these are exotic edge cases. They’re the normal cost of building something that looks effortless to the end user. The complexity didn’t disappear, it just moved from the user’s experience into your folder structure.

### Bringing this together

Parallel routes solve the problem of showing multiple independent pieces of content on one page, at the cost of managing more independent moving parts. Intercepting routes solve the problem of showing different content for the same URL depending on context, at the cost of maintaining two versions of the same content that have to stay in sync. Combine them, and you get the shareable modal pattern used across Instagram, Pinterest, and plenty of e-commerce quick views, but only if the default fallback is in place, the dot convention is correct, and both versions of the content are kept honest with each other.

Out of everything in this series so far, this topic was the one that made me stop and think, that’s clever, before it made me think, oh, that’s also a lot to keep track of. If you’re learning this too, I’d love to know if you’ve spotted this pattern in an app you use daily without ever noticing it was there. Drop it in the comments.
