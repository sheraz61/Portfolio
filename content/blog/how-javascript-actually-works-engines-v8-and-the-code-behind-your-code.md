---
title: "How JavaScript Actually Works: Engines, V8, and the Code Behind Your Code"
date: "2026-03-31"
description: "From source code to machine instructions: JIT compilation, Ignition bytecode interpreter, TurboFan optimization passes, and hidden classes in V8."
tags: ["JavaScript","V8","Compilers","Software Engineering"]
sections: ["backend","frontend"]
cover: "/images/blog/how-javascript-actually-works-engines-v8-and-the-code-behind-your-code/fig-01.png"
---

You’ve written JavaScript. You’ve used it to build things. But have you ever paused and wondered what actually *happens* to your code after you write it? Who reads it? Who runs it?

Modern applications rely heavily on performance, and understanding what happens beneath the surface changes how we write code. So I decided to step back from frameworks and revisit fundamentals exploring JavaScript engines, runtime behavior, and especially the internal workings of the V8 engine.

### First, What Even Is a JavaScript Engine?

Think of a JavaScript engine the way you’d think of a translator working at the United Nations. Your JavaScript is a speech given in English. The CPU the actual hardware doing the work only understands one very specific language: machine code (ones and zeros). The engine is the translator sitting in the middle, taking your human-readable JavaScript and converting it into something the machine can actually execute.

Every browser ships with its own engine. They all do the same job, but they do it differently, with different levels of speed and cleverness. While developers write the same JavaScript language, different engines handle execution internally.

### The Big Four Engines

**SpiderMonkey** is the grandfather of JavaScript engines. It was built by Brendan Eich the same person who invented JavaScript itself back in the Netscape Navigator days. It started as a simple line-by-line interpreter, but today it’s a sophisticated beast. Mozilla maintains it, and it powers Firefox.

**V8** is Google’s engine, and it’s the one we’ll focus on most today. It powers Chrome and crucially Node.js. That means when you run a backend server with Express, V8 is doing the heavy lifting. It’s famous for being blindingly fast and can even be embedded inside C++ applications.

**Chakra** was Microsoft’s engine, used in Internet Explorer and the old Edge browser. Before that, it powered JScript, Microsoft’s own flavor of JavaScript. (If you’ve ever cursed at IE compatibility bugs, Chakra is partly to blame and partly your friend.)

**JavaScriptCore (JSC)** lives inside Safari and powers most Apple applications. If you’ve ever built a React Native app that runs on iOS, JSC is what’s executing your JavaScript on the device.

### Why Was V8 Even Built?

Back in 2008, the web was getting ambitious. Gmail, Google Maps these weren’t simple pages anymore. The old engines were *interpreters*: they read your code line by line and executed each line immediately, like reading a recipe out loud while cooking. It worked, but it was slow.

Google needed something faster. So they built V8 with a completely different philosophy: don’t just interpret the code, *compile* it. Specifically, they introduced JIT compilation **Just In Time**. Instead of reading line by line, V8 translates frequently-used code into machine code on the fly, right when it’s needed. The result was JavaScript that ran dramatically faster.

### A Look Back: The Classic V8 Architecture

To really appreciate how modern JavaScript engines work, it helps to understand how V8 was originally built. Before version 5.9 was released in 2017, V8 didn’t use an interpreter at all. Instead, it relied on a unique two-compiler system.

Here is how the old engine room operated:

![](/images/blog/how-javascript-actually-works-engines-v8-and-the-code-behind-your-code/fig-01.png)

### 1\. The Two Compilers: The Sprinter and the Optimizer

V8 originally tackled the “fast startup vs. fast execution” problem using two distinct compilers:

-   **Full-codegen (The Sprinter):** When your JavaScript first executed, V8 used this simple, lightning-fast compiler. It took your parsed JavaScript and translated it *directly* into machine code without any intermediate steps or transformations. It didn’t produce optimized code, but it allowed your application to start running almost instantly.
-   **Crankshaft (The Optimizer):** Once the code was running, this more complex Just-In-Time (JIT) compiler stepped in. It took over the heavy lifting to produce highly-optimized machine code for the parts of your app that were used the most.

### 2\. The Multi-Threaded Kitchen

To make sure your app didn’t freeze while Crankshaft was doing its heavy math, V8 utilized several internal threads working together simultaneously:

-   **The Main Thread:** The head chef. It fetched your code, compiled it with `full-codegen`, and executed it.
-   **The Compiler Thread:** The background worker. It allowed the main thread to keep running the app while it quietly optimized code behind the scenes.
-   **The Profiler Thread:** The floor manager. It monitored the running code to see which functions took up the most time (the “hot code”) and flagged them for Crankshaft to optimize.
-   **Garbage Collector Threads:** The cleanup crew handling memory sweeps.

### 3\. How the Handoff Worked (Enter Hydrogen)

So, how did a piece of code go from being unoptimized to lightning fast?

When the **Profiler thread** gathered enough data to identify a frequently used method, it tapped **Crankshaft** on the shoulder.

In a separate background thread, Crankshaft would take the JavaScript Abstract Syntax Tree (AST) for that specific method and translate it into a high-level representation called **Hydrogen**. Hydrogen used a format called Static Single-Assignment (SSA), which is essentially a highly structured, strict version of the code that is much easier for a computer to analyze.

Almost all of the heavy, complex performance optimizations happened right here at the Hydrogen level before being pushed down into the final, blazing-fast machine code.

### The Modern Era: The Two-Step System (Ignition & TurboFan)

Since 2017, V8 has moved away from the old dual-compiler setup. Today, it uses a highly efficient, streamlined two-stage approach. Understanding how these two stages work together will fundamentally change how you write JavaScript.

![](/images/blog/how-javascript-actually-works-engines-v8-and-the-code-behind-your-code/fig-02.png)

### Stage 1: Ignition (The Interpreter)

When your code first loads, V8 doesn’t try to optimize anything right out of the gate. Instead, it hands your code to a component called **Ignition**.

Ignition is V8’s interpreter. Its job is to quickly convert your JavaScript into something called “bytecode” a simpler, lower-level representation of your code. Think of this like a rough draft translation. It might not be perfectly polished for speed, but it is incredibly fast to produce, which means your application can start executing almost instantly.

### Stage 2: TurboFan (The JIT Compiler)

While Ignition is busy running your bytecode, V8 is quietly watching. A profiler thread sits in the background, silently observing the execution: *Which functions are being called hundreds of times? Which loops are running constantly? Which parts of the code are really “hot”?*

When the profiler identifies this “hot code,” it hands it off to **TurboFan** V8’s modern, heavy-duty optimizing compiler. TurboFan takes the time to compile that specific, frequently used code into highly optimized machine code. It makes it almost as fast as if you had written it natively in C++.

The next time your application needs to run that specific function, instead of interpreting it again with Ignition, V8 routes it through the blazing-fast compiled version.

**Real-World Impact:** Have you ever noticed that a Node.js server often gets faster at handling requests after it has been running for a few minutes? This is exactly why! As the server “warms up,” V8 identifies the hot paths (like your most popular API routes) and TurboFan increasingly optimizes them.

### The Secret Weapon: Hidden Classes

Here is something that genuinely surprised me when I first learned it, and it is probably the most useful takeaway in this article for practical, day-to-day coding.

JavaScript is a prototype-based, dynamic language. There are no strict classes, and you can add or remove properties from an object whenever you want. But that ultimate flexibility makes JavaScript hard to optimize

In statically typed languages like Java or C++, object properties are defined before compilation. The engine knows exactly how much memory to allocate, and the properties are stored in a continuous buffer with fixed offsets. Retrieving a value is mathematically instant.

JavaScript interpreters traditionally couldn’t do this. Because an object’s shape could change at any moment, they had to use dictionary-like structures (hash tables) to store the location of property values in memory. Doing a dictionary lookup every time you want to access `user.name` is computationally expensive and slow.

**How V8 Solves This** V8 circumvents this problem by secretly creating fixed object layouts at runtime, called **Hidden Classes**.

Imagine you run a fast-paced restaurant. You have a standard order form. Every regular customer gets the same form: *Name*, *Dish*, *Table Number* always in that exact order. Because the structure is perfectly consistent, your kitchen staff can process it instantly without thinking.

Now, imagine a customer hands you a random sticky note. The fields are in a different order, the table number is missing, and there is a “special request” field nobody else uses. Your staff has to stop, read the whole note, and figure out its unique structure before they can cook. That is slow.

V8 wants the standard order form. When you run `new Point(1, 2)`, V8 does something fascinating:

1.  It creates an empty hidden class, let’s call it `C0`.
2.  When your code executes `this.x = x`, V8 creates a new hidden class, `C1`, which stores the memory offset for `x`. It updates `C0` with a "transition path" that says: *If property 'x' is added, jump to C1*.
3.  When your code executes `this.y = y`, it repeats the process, creating `C2` and a transition path from `C1` to `C2`.

As long as you create objects the same way, they share this `C2` hidden class, and V8 knows exactly where to find their data in memory. But if you change the order, you force V8 to create completely separate, unoptimized transition paths:

```javascript
// V8 is happy — these objects share the exact same hidden class (blueprint)
const point1 = { x: 10, y: 20 };
const point2 = { x: 5, y: 15 };

// V8 is NOT happy — these end up with different hidden classes!
const point3 = { x: 10, y: 20 };
const point4 = { y: 20, x: 10 }; // Same properties, but a different transition order
```

Because `point4` initialized `y` before `x`, it took a different transition path. It does not share a hidden class with `point3`, which breaks V8's ability to optimize them together.

**Rule of thumb: Always initialize your dynamic properties in the exact same order.**

### Inline Caching: The Engine’s Memory Trick

Hidden classes are the foundation for V8’s ultimate speed boost: **Inline Caching**. Whenever a method is called on an object, V8 has to look up that object’s hidden class to figure out the memory offset of a specific property. But V8 is smart. It relies on the observation that repeated calls to the same method tend to occur on the same type of object.

If V8 successfully runs a method twice using the same hidden class, it stops doing the lookup. It caches the memory offset directly. The next time the function is called, V8 completely bypasses the hidden class lookup and jumps straight to the raw memory address.

It is exactly like a barista who has made your morning coffee a hundred times. They don’t need to ask for your order or read the cup anymore the second you walk in, they just start making it.

**The Danger of Deoptimization** But what happens if one day you walk into the coffee shop and order something completely different? The barista has to stop, throw away the cup they started, and ask you to repeat yourself. That moment of confusion slows everything down.

This happens in V8 when it encounters an object with a different hidden class than it expected. If you pass an object with a different shape into a heavily optimized, inline-cached function, V8 panics. Its assumptions are broken. It throws away the blazing-fast machine code, **deoptimizes**, and falls back to the slower, dictionary-lookup method to figure out what to do.

### The Final Step: Machine Code and the “Hot Swap”

Whether V8 is using its classic architecture (lowering Hydrogen graphs into a machine-specific format called Lithium) or its modern TurboFan compiler, the final destination is always the same: **Architecture-specific Machine Code**.

But here is where V8 pulls off one of its most impressive magic tricks: **On-Stack Replacement (OSR)**. Imagine you wrote a heavy, long-running `while` loop. V8 starts executing it using the slower interpreter. Halfway through the loop, the profiler realizes this code is "hot" and compiles a highly optimized machine-code version in the background.

But wait the original loop is *already running*. V8 isn’t going to wait for it to finish, and it certainly isn’t going to restart the loop from scratch. Instead, V8 performs an On-Stack Replacement. It seamlessly transforms the current context (the stack and memory registers) and swaps to the optimized version *in the middle of the execution*.

It is the software equivalent of changing the tires on a race car while it is still driving around the track.

**The Safety Net: Deoptimization** Of course, changing tires on a moving car is risky. If V8 makes an assumption to optimize your code (like assuming an object will always have a specific hidden class), and that assumption suddenly turns out to be false, V8 uses a safeguard called **Deoptimization**. It throws away the optimized machine code and safely reverts the car back to the slower, unoptimized tires so the program doesn’t crash.

### The Cleanup Crew: Garbage Collection

Finally, a JavaScript engine wouldn’t be complete without memory management.

V8 uses a traditional “Mark-and-Sweep” approach to clean up memory (objects and variables) that your application is no longer using.

-   **Mark Phase:** The engine goes through memory and “marks” everything that is still active and needed.
-   **Sweep Phase:** It sweeps away everything that wasn’t marked, freeing up space.

Traditionally, the Marking phase requires a “Stop-The-World” pause. This means all JavaScript execution must completely halt while the engine looks through memory.

To go back to our restaurant analogy: Imagine if, every time the busboy needed to clean empty tables, the manager yelled, *“EVERYONE FREEZE!”* All the waiters stopped moving, and all the customers had to pause mid-bite until the cleaning was done. Your restaurant would feel incredibly laggy and frustrating.

To fix this, V8 uses **Incremental Marking**. Instead of walking the entire memory heap at once, it walks a tiny portion, stops, and lets your JavaScript resume execution. The next time it pauses, it picks up exactly where it left off. By breaking the massive cleanup job into tiny, millisecond-sized chunks, V8 ensures your application remains smooth and responsive without any noticeable freezes. (The actual sweeping phase is then cleverly handled in the background by separate threads).

### Practical Tips for Writing V8-Friendly Code

Now that you understand how the engine thinks, here’s how to work with it:

**1\. Initialize object properties in the same order, always.** Don’t add properties conditionally after construction if you can avoid it. Give your objects a consistent shape.

**2\. Don’t change the type of a variable.** If a variable starts as a number, keep it a number. V8 optimizes based on the types it sees. Switching from a number to a string mid-function throws away those optimizations.

**3\. Avoid** `**delete**` **on object properties.** Deleting a property changes the object's hidden class and forces deoptimization. Set the value to `null` instead.

**4\. Write monomorphic functions.** Functions that are always called with the same type of arguments are much easier for V8 to optimize. Polymorphic functions (called with many different types) are harder to cache.

**5\. Declare all properties in the constructor.** Don’t add properties to an object after it’s been created. Put everything in the constructor this gives V8 a stable blueprint from the start.

### Conclusion

When we just write code in our editors, it is easy to take the underlying machinery for granted. But understanding what happens under the hood of the V8 engine from JIT compilation and hidden classes to inline caching and garbage collection fundamentally changes how you view JavaScript. Writing “good code” isn’t just about making it readable for other developers. It is about making it predictable for the engine.I hope this deep dive helped clear up some of the magic behind JavaScript! In the next article, we’ll go deeper into the JavaScript runtime itself the event loop, the callback queue, the heap, and memory management. We’ll also look at common memory leak patterns and the garbage collection algorithms V8 uses to clean up.

If any of this felt like magic before, I hope it feels a little more like engineering now. Understanding your tools doesn’t just make you faster it makes you more confident.
