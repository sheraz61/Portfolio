---
title: "JavaScript’s Hidden Engine: How the Event Loop, Memory, and Garbage Collection Actually Work"
date: "2026-04-24"
description: "An in-depth look under the hood of JavaScript runtimes: microtask queues, macrotasks, stack frames, heap allocation, and mark-and-sweep garbage collection."
tags: ["JavaScript","Node.js","Memory Internals"]
sections: ["backend","frontend"]
cover: "/images/blog/javascripts-hidden-engine-how-the-event-loop-memory-and-garbage-collection-actually-work/fig-01.png"
---

I want to be honest with you about why I am writing this. I have an interview coming up, and every time someone asks me about the event loop or memory management, I answer in fragments. I know the pieces. I just cannot connect them into a coherent story under pressure. So I sat down, went through everything from scratch, and wrote it out in a way that actually makes sense to me. If it helps you too, even better.

We are going to cover a lot of ground here. The event loop, the callback queue, microtasks and macrotasks, stack memory versus heap memory, why memory management exists as a problem at all, garbage collection in several forms, how V8 specifically manages memory, what memory leaks look like in JavaScript, and how to prevent them. By the end, you should be able to talk about any of this in an interview without losing the thread.

![](/images/blog/javascripts-hidden-engine-how-the-event-loop-memory-and-garbage-collection-actually-work/fig-01.png)

## The event loop start here, everything else builds on it

JavaScript is single-threaded. That is the first thing to understand, and it is also the thing that seems like a flaw until you understand why it works so well. Single-threaded means only one thing can happen at a time. One piece of code runs, finishes, and then the next piece runs. There is no parallel execution of JavaScript code.

**“So how does a single-threaded language handle something like fetching data from a server without freezing the entire page?”** That is where the event loop comes in.

Think about what happens when you order food at a restaurant. You place your order and sit down. You do not stand at the counter waiting. The kitchen works on your order while you do other things. When the food is ready, someone brings it to you. JavaScript works the same way. When you make a network request, JavaScript hands it off to the browser’s web APIs and keeps going. When the response comes back, it gets put in a queue. The event loop watches that queue and, when the call stack is empty, picks the next item off the queue and runs it.

The **call stack** is where your synchronous code runs. Every time you call a function, it gets pushed onto the stack. When it returns, it gets popped off. The stack follows a simple rule: last in, first out. If function A calls function B, B goes on top of A. B finishes and gets popped. A finishes and gets popped. Clean and predictable.

```javascript
function greet(name) {
  return "Hello, " + name;
}

function main() {
  let result = greet("Ali");
  console.log(result);
}

main();

// Call stack at peak:
// greet("Ali")  <- top
// main()
```

Now add asynchronous code and things get more interesting.

```javascript
console.log("one");

setTimeout(() => {
  console.log("two");
}, 0);

console.log("three");

// Output: one, three, two
```

Even though the timeout is zero milliseconds, “two” prints last. Why? Because setTimeout is a **web API**. The browser handles it outside of JavaScript. When the timer fires, the callback does not jump straight onto the call stack. It goes into the callback queue, also called the **macrotask queue**. The event loop only picks things from that queue when the call stack is completely empty. “one” and “three” run synchronously first. Then the stack empties. Then the event loop sees the callback waiting and runs it.

> *“The event loop has one job: watch the call stack, watch the queues, and when the stack is empty, move the next task over. That is it. Everything else is a consequence of that one rule.”*

## Microtasks versus macrotasks

Here is where most explanations start getting fuzzy. There are actually two queues, not one, and they have different priorities.

The **macrotask queue** holds things like setTimeout callbacks, setInterval callbacks, and I/O events from the browser. These are the heavy-hitters, the things that happen at the rhythm of the browser’s event loop tick.

The **microtask queue** holds Promise callbacks and anything queued with `queueMicrotask()`. The critical difference is when they run. After every single task from the call stack, before the event loop picks the next macrotask, it drains the entire microtask queue. Everything in microtasks runs first, completely, before any macrotask gets its turn.

```javascript
console.log("start");

setTimeout(() => console.log("macrotask"), 0);

Promise.resolve().then(() => console.log("microtask 1"))
                 .then(() => console.log("microtask 2"));

console.log("end");

// Output:
// start
// end
// microtask 1
// microtask 2
// macrotask
```

Walk through this slowly. “start” runs synchronously. setTimeout registers a macrotask. The Promise registers a microtask. “end” runs synchronously. The call stack is now empty. Before the event loop can touch the macrotask queue, it checks the microtask queue. Both Promise callbacks run. Now the microtask queue is empty. Now, finally, the macrotask runs.

This ordering matters a lot in practice. If you have a Promise chain that keeps adding new microtasks, you can actually starve macrotasks. The event loop will keep servicing microtasks and never get to your setTimeout. It is rare, but it is a real thing.

### Interview questions

1.  What is the event loop and how does it work?
2.  What is the difference between microtasks and macrotasks?
3.  Why does setTimeout with 0ms not run immediately?
4.  What happens if you create an infinite Promise chain?

## Memory, what it actually is and why it needs managing

Let us talk about memory before we talk about garbage collection, because garbage collection only makes sense if you understand the problem it is solving.

When your program runs, it needs somewhere to store things. Variables, function arguments, objects, arrays all of it has to live somewhere in physical RAM while your program is using it. Memory management is the process of deciding when to allocate space for those things and, more importantly, when to give that space back so it can be used for something else.

In older languages like C, you did this manually. You called `malloc()` to ask the operating system for a chunk of memory, used it, and called `free()` when you were done. Simple in theory. Catastrophic in practice. Forgetting to call `free()` means that memory sits claimed and unused forever, growing over time until your program either crashes or becomes unusable. That is a memory leak. Writing to memory you already freed is even worse. These bugs are notoriously difficult to track down because they often do not crash immediately. They corrupt things quietly and the errors show up somewhere completely unrelated.

Modern languages solve this in different ways. JavaScript uses automatic garbage collection. You allocate memory by creating a variable or an object, and the runtime figures out when you are done with it and cleans it up. You never call `free()`. But understanding what the garbage collector is doing behind the scenes is what separates developers who write leak-free code from developers who wonder why their app's memory keeps climbing.

## Stack memory and heap memory

Your program’s memory is divided into two main regions and they behave very differently.

The **stack** is fast, small, and highly organized. When you call a function, the runtime allocates a stack frame for that function, containing its local variables and arguments. When the function returns, the entire frame is instantly released. Stack allocation is essentially free in terms of cost because it is just moving a pointer. The downside is that the stack is small and everything on it has to have a known, fixed size at compile time.

The **heap** is larger, slower, and more flexible. Objects, arrays, closures, anything whose size is not known in advance or that needs to outlive the function that created it goes on the heap. Heap allocation is more expensive because the runtime has to find a free block of the right size, and cleaning up the heap is where garbage collection does its work.

In JavaScript, primitive values like numbers, booleans, and strings generally live on the stack or are stored by value. Objects and arrays live on the heap, and what goes on the stack is a reference, a pointer, to where they actually live in heap memory. This is why when you do `let a = {x: 1}` and then `let b = a`, both a and b point to the same object. You copied the reference, not the object itself.

```javascript
let a = { x: 1 };
let b = a;

b.x = 99;
console.log(a.x); // 99 same object in heap memory

let num1 = 5;
let num2 = num1;
num2 = 10;
console.log(num1); // 5 primitives are copied by value
```

### Interview questions

1.  Why do objects get passed by reference in JavaScript?
2.  What is the difference between the stack and the heap?

## How different languages solve the memory problem

Before we get to JavaScript’s specific approach, it helps to understand the landscape. Different languages have solved memory management very differently, and each approach has trade-offs.

## Manual memory management

C and C++ leave memory management entirely to the programmer. You decide when to allocate and when to free. You have maximum control and maximum performance, but you also have maximum responsibility. The bugs that come from this, use-after-free, double-free, memory leaks, are some of the most dangerous in software. A lot of security vulnerabilities in history trace back to manual memory mismanagement.

## Reference counting

The idea is simple. Every object keeps a counter tracking how many things are pointing at it. When you create a reference, the counter goes up. When a reference goes away, the counter goes down. When it hits zero, the object is freed immediately.

Python and Swift use reference counting. The appeal is that memory gets freed the instant it is no longer needed. The fatal weakness is circular references. If object A holds a reference to object B, and object B holds a reference back to A, both counters will always be at least one. Neither will ever reach zero. Neither will ever be freed. Reference counting alone cannot handle cycles, which is why languages that use it also typically add a separate cycle detector on top.

## Resource Acquisition Is Initialization (RAII)

This is a C++ pattern that sounds more intimidating than it is. The idea is that you tie the lifetime of a resource directly to the lifetime of a variable. When the variable is created, the resource is acquired. When the variable goes out of scope, the resource is automatically released. C++ destructors make this work. It is elegant for synchronous code and is actually the inspiration behind Rust’s ownership model.

## Automatic Reference Counting (ARC)

Swift and Objective-C use ARC. It is reference counting, but the compiler inserts the retain and release calls for you automatically at compile time. You get the predictability of reference counting without writing the boilerplate. The circular reference problem still exists, which is why Swift has weak and unowned reference types to break cycles explicitly.

## Ownership

Rust takes a completely different approach. The compiler tracks which variable “owns” each piece of memory at compile time. A value can only have one owner at a time. When the owner goes out of scope, the memory is freed. No runtime garbage collector is needed at all. Memory safety is enforced at compile time rather than runtime. The cost is that Rust’s borrow checker is famously strict, and learning to work with it takes time. The benefit is zero-cost memory safety with no GC pauses.

## Garbage collection mark and sweep

JavaScript, Java, Go, and most other modern high-level languages use garbage collection. The garbage collector runs periodically, figures out which objects are no longer reachable from any part of your program, and frees them.

The classic algorithm is mark and sweep. It runs in two phases. In the mark phase, the GC starts from a set of root references, things like global variables and the current call stack, and traverses every object reachable from those roots. Every object it can reach gets marked as alive. In the sweep phase, it goes through all memory and frees everything that was not marked. Simple, effective, and handles circular references naturally because the question is not “is someone pointing at this?” but “can anyone actually reach this from the roots?”

![](/images/blog/javascripts-hidden-engine-how-the-event-loop-memory-and-garbage-collection-actually-work/fig-02.gif)

The trade-off is that traditional mark and sweep requires stopping the entire program while it runs. This is called a stop-the-world pause. For most programs, that pause is imperceptible. For real-time applications or games running at 60 frames per second, even a few milliseconds of pause causes a visible stutter.

### Interview questions

1.  What is the difference between reference counting and mark and sweep GC?
2.  What is a circular reference and why is it a problem?
3.  What is RAII?

## How V8 actually manages memory, this is the JavaScript one

V8 is the JavaScript engine that runs in Chrome and Node.js. When people talk about JavaScript performance, they are usually really talking about V8. And V8 has a specific, well-designed memory structure that is worth understanding in detail.

![](/images/blog/javascripts-hidden-engine-how-the-event-loop-memory-and-garbage-collection-actually-work/fig-03.png)

## The heap is divided into generations

V8’s heap is split into regions, and the most important distinction is between the young generation and the old generation. This design is based on a well-studied observation called the generational hypothesis: most objects die young. In a typical program, most of the objects you create are short-lived. A function runs, creates a few local objects, finishes, and those objects are never needed again. A small number of objects, the ones that stick around, tend to live for a long time.

V8 exploits this by treating young and old objects completely differently.

The young generation, also called the nursery or new space, is where all newly created objects start. It is relatively small, typically a few megabytes. Garbage collection here is called minor GC or Scavenge, and it runs very frequently. The key insight is that because most objects die young, the minor GC can be fast: it only needs to find the few objects that survived, copy them somewhere safe, and then declare the entire old region clean. It does not have to scan everything. It scans only what survived.

Objects that survive a couple of minor GC cycles get promoted to the old generation, also called old space. The old generation is larger, and garbage collection here is called major GC or full GC. It runs less frequently but takes more time because it is managing a larger, more complex space.

## Minor GC (Scavenge), how it actually works

The young generation is divided into two equal halves: the active semi-space, where live objects are, and the inactive semi-space, which starts empty. When minor GC runs, it scans the active semi-space, finds every object that is still reachable, and copies those objects into the inactive semi-space. When it is done, the roles flip. The inactive semi-space, now containing the survivors, becomes the active one. The old active semi-space, now containing only garbage, is completely wiped clean in one operation.

Think about moving apartments. Instead of sorting through all your stuff in place, deciding what to throw away, and then cleaning the mess, you just pack everything you want to keep into boxes, move to a new apartment, and leave the old one for someone else to clear out. That is Scavenge. It is fast because copying a few live objects is much cheaper than sweeping through a sea of dead ones.

Objects that survive two rounds of Scavenge get promoted to the old generation. V8 has decided they have earned their place in long-term storage.

## Major GC, how it handles the old generation

The old generation uses a mark and sweep approach, but V8 has evolved it significantly to reduce pause times. The basic mark and sweep idea is what we already covered: traverse from roots, mark everything reachable, sweep everything unmarked. But V8 adds a compaction step for certain regions: after sweeping, it moves surviving objects together to eliminate fragmentation. Fragmented memory, full of small holes between live objects, is wasteful and slows down future allocations.

The naive version of this would stop your entire program while the GC works. V8 avoids most of that pause through three techniques that are worth knowing by name.

**Incremental GC** breaks the marking work into small chunks and interleaves them with normal program execution. Instead of one long pause to mark the entire heap, you get many tiny pauses spread across many event loop ticks. Each individual pause is much shorter, even though the total work is the same.

**Concurrent GC** goes further. It runs garbage collection work on separate background threads at the same time as your JavaScript code runs. The main thread keeps executing your program while worker threads do the marking work in parallel. This requires careful coordination to handle cases where your JavaScript modifies objects while the GC is trying to mark them, but V8 handles that complexity so you do not have to.

**Parallel GC** uses multiple threads to do GC work, but unlike concurrent GC, it still pauses the main thread. The difference is that the pause is shorter because the work is split across multiple threads. If marking the heap takes 10ms with one thread, it might take 3ms with four threads running in parallel.

> *Incremental GC spreads the pauses out. Concurrent GC overlaps GC work with your code. Parallel GC splits the pause across multiple threads to shorten it. Real-world V8 uses all three, depending on what phase it is in.*

### Interview questions

1.  What is the generational hypothesis?
2.  What is the difference between minor GC and major GC in V8?
3.  What is the difference between concurrent, incremental, and parallel GC?
4.  When does an object get promoted from young to old generation?

## Memory leaks in JavaScript

A memory leak in JavaScript is not the same as a crash. Your program keeps running. It just slowly uses more and more memory because the garbage collector cannot free things it should be able to free. The objects are still technically reachable, so the GC marks them as alive and leaves them alone. But your code is never going to use them again. They just accumulate.

There are three types of leaks that come up constantly in interviews and in real codebases.

## Accidental global variables

In non-strict mode JavaScript, if you assign to a variable without declaring it, it becomes a global. Global variables are attached to the `window` object in browsers. The window is always reachable. So anything attached to it stays in memory for the lifetime of the page. If you do this in a function that runs thousands of times, you are adding thousands of references to the global scope that never go away.

```javascript
function processData(data) {
  result = transform(data); // forgot "let" or "const"
  // "result" is now window.result a global
  // Every call to processData overwrites it but the previous
  // value may keep other objects alive through closures
}

// The fix:
function processData(data) {
  const result = transform(data); // scoped properly
}
```

Using `"use strict"` at the top of your files makes this a runtime error instead of a silent leak. In modern JavaScript with ES modules, strict mode is on by default.

## Detached DOM nodes

This one is subtle. You grab a reference to a DOM element, keep it in a JavaScript variable, and then remove that element from the document. The element is no longer visible and no longer part of the page. But your JavaScript variable still holds a reference to it. The GC cannot collect it because it is still reachable through your variable. If that element has child nodes, all of those are also kept alive, even though the entire subtree is effectively orphaned from the visible page.

```javascript
let detachedNode;

function createLeak() {
  let container = document.getElementById("container");
  detachedNode = container; // module-level reference
  document.body.removeChild(container);
  // container is removed from DOM but detachedNode still points to it
  // The entire DOM subtree under container stays in memory
}

// The fix: null out the reference when done
function noLeak() {
  let container = document.getElementById("container");
  document.body.removeChild(container);
  // No external reference held GC can collect it
```

## Closures holding onto large objects

Closures are one of JavaScript’s most powerful features and also one of its most common sources of leaks. A closure captures the variables from its surrounding scope. If that outer scope contains something large, like a big array or a reference to a DOM element, the closure will keep it alive for as long as the closure itself is alive.

```javascript
function attachHandler() {
  const hugeData = new Array(1000000).fill("data"); // 1 million items

  document.getElementById("btn").addEventListener("click", function() {
    console.log("clicked");
    // This closure captures hugeData even though it never uses it
    // hugeData stays in memory as long as the button exists
  });
}

// The fix: do not capture what you do not need
function attachHandler() {
  const hugeData = new Array(1000000).fill("data");
  const summary = summarize(hugeData); // extract only what the handler needs
  hugeData = null; // explicitly release the large array

  document.getElementById("btn").addEventListener("click", function() {
    console.log(summary); // only the small summary is captured
  });
}
```

The deeper issue with closures and event listeners is that if you never remove the event listener, the closure never goes away. The button going out of scope does not help if the listener is still attached to it. Always remove event listeners when you are done with them.

## Forgotten timers and intervals

This is the most common one in React codebases. You set up a setInterval inside a component. The component unmounts. But the interval is still running, and whatever callback it holds is keeping things alive. The callback might close over component state, causing stale state bugs on top of memory leaks.

```javascript
// Leaky
useEffect(() => {
  const interval = setInterval(() => {
    fetchData().then(setData);
  }, 5000);
  // interval never cleared — keeps running after unmount
}, []);

// Fixed
useEffect(() => {
  const interval = setInterval(() => {
    fetchData().then(setData);
  }, 5000);

  return () => clearInterval(interval); // cleanup on unmount
}, []);
```

### Interview questions

1.  What are common causes of memory leaks in JavaScript?
2.  How do closures cause memory leaks?
3.  How would you diagnose a memory leak in a production app?
4.  What is a detached DOM node?
5.  How do you prevent event listener leaks?

## Bringing it all together

I have been studying these topics for weeks now, and the thing that finally made them click for me is realizing they are all answering the same question from different angles: how does a single-threaded language remain responsive while handling work that takes time, and how do we ensure the memory used by that work gets cleaned up afterward?

The event loop keeps JavaScript from blocking. It lets you make a network request without freezing the page by handing the work off and getting notified when it is done. Understanding the microtask and macrotask queues tells you exactly when those notifications arrive and in what order, which explains a huge range of subtle bugs that look mysterious until you know the mechanics.

Memory management is the other side of the same coin. Every object you create costs something. The runtime works hard to collect what you no longer need, and V8 does this quite cleverly with its generational approach. But clever garbage collection cannot save you from holding references you did not mean to hold. That is on us as developers to understand and prevent.

If I had to give you one sentence to hold onto from everything here: the garbage collector can only free what is unreachable, and it is surprisingly easy to accidentally keep things reachable longer than you intended. Closures do it. Detached DOM nodes do it. Forgotten timers do it. Once you internalize that, reading your own code for potential leaks becomes a different kind of skill.

Good luck in your interviews.
