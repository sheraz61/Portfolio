---
title: "Why Your Average Response Time Is Lying to You"
date: "2026-10-30"
description: "A pizza shop hangs a sign in its window. Average delivery time, 25 minutes. Last Friday, one customer waited two hours for a cold pie. Both of those facts are true at the same time."
tags: ["System Design Interview","DDIA","System Design Concepts","Design Systems","Distributed Systems"]
sections: ["ddia","system-design"]
ddiaChapter: 2
cover: "/images/blog/why-your-average-response-time-is-lying-to-you/fig-01.png"
---

A pizza shop hangs a sign in its window. Average delivery time, 25 minutes. Last Friday, one customer waited two hours for a cold pie. Both of those facts are true at the same time.

Now swap the pizza shop for a website. The dashboard says average response time, 200 milliseconds. Every chart is green. Meanwhile a real user is staring at a spinner for five seconds. Same trick, same hiding place.

![](/images/blog/why-your-average-response-time-is-lying-to-you/fig-01.png)

By the end of this piece you will know why the average hides that user, how to read p50, p95, and p99 so it stops happening to you, and why a problem that touches only 1 percent of calls can slow down roughly 7 percent of page loads once each page waits on seven calls. The most surprising part is what happens when one page depends on seven backend services.

This is day five. The section I read today is about measuring response time without fooling yourself.

## Where the Time Goes in One Request

Think about ordering lunch at a busy counter. Once you place your order, you wait in line, the cook makes your food, and someone hands it to you. The time from placing the order until you receive it is a useful picture of response time. A request to a server follows a similar path. It travels through the network, may wait in a queue, gets processed, and travels back.

The book draws this as a timeline, with the client on one line and the service on another. The response time the client sees is built from several pieces. Network latency on the way to the service. Queueing delay while the request waits its turn. Service time, which is the server doing the work. A short wait to get the response out. Then network latency again on the way back.

![](/images/blog/why-your-average-response-time-is-lying-to-you/fig-02.png)

Only one of those pieces is the server working. The rest is waiting or travelling. Put some numbers on it. Say the request takes 20 milliseconds to reach the server, waits 30 milliseconds in line, gets processed for 50 milliseconds, and takes 20 milliseconds to travel back. To keep the math simple, leave out the short wait on the way out. The client waited 120 milliseconds. The server’s processing time was 50 milliseconds. Both numbers are correct. They answer different questions, and only the first one is what the user felt.

## The Same Request Can Take Different Amounts of Time

Send the exact same request a thousand times and you will see a spread of different response times. Think of a daily commute. Same route, same car. Some mornings every light is green. Other mornings a delivery truck blocks the lane and the trip takes twice as long.

Servers have their own versions of the delivery truck. The CPU switches to a background task for a moment. A network packet gets lost and has to be sent again. The program pauses to clean up memory, which is called a garbage collection pause. A piece of data is missing from memory, so the system has to fetch it from disk.

Network jitter describes variation in network delay. In day four, the same word meant something different, deliberately adding randomness to retry waits so that clients do not all retry at the same moment. Here it is delay that varies on its own, without anyone asking for it.

## Head-of-Line Blocking: One Slow Request Holds Up Everyone Behind It

Picture a supermarket with one open register. The person ahead of you has a full cart and a dispute about a coupon. You are holding a single banana. Your own checkout would take five seconds, but you wait ten minutes.

A server can run into the same problem when requests wait in a shared queue to be handled. It can only work on a limited number of things at once, limited by something like its number of CPU cores. A slow request at the front can delay the quick ones behind it. This is called head-of-line blocking. The requests behind the slow one might take very little time to process, but the client still sees a slow response, because most of its time went to waiting.

This also explains why the book insists on measuring response time on the client side. Queueing delay is not part of service time. If the server measures only the time spent processing a request, it may report five seconds of work and miss the ten minutes the request spent waiting in the queue.

## Average, Median, and Percentiles

Response time changes from one request to the next, so it makes more sense to treat it as a spread of values instead of a single number. Most requests are fast. A few take much longer. Those slow ones are called outliers.

Here is the idea drawn out, in the style of the book’s figure. Each bar is one request out of 100, and the height is how long it took. The lines show where the mean, the median, and the percentiles land. Notice that the mean sits above the median. The slow requests drag it up.

![](/images/blog/why-your-average-response-time-is-lying-to-you/fig-03.png)

Go back to the pizza shop and take 100 deliveries. Ninety arrive in 20 minutes. Five arrive in 40 minutes. Four arrive in 75 minutes. One arrives after 150 minutes.

Add them up and divide by 100. The mean, or average, is 24.5 minutes. Round it up and it is the number on the sign. But no delivery in this example took 24.5 minutes. Most customers waited 20 minutes, and a smaller group waited much longer. The average squeezes all of those different experiences into one number, and it makes the shop look more consistent than it was. It hides the five people who waited longer than an hour. That is the book’s point about the mean. It does not tell you how many users experienced the delay.

Percentiles fix this. Sort all 100 deliveries from fastest to slowest and read off a position in the list.

The median, also called p50, is the 50th percentile. About half the deliveries took this long or less, and about half took this long or more. Here it is 20 minutes. This is the closest thing to a typical experience.

The p95 is the 95th percentile. Here it is 40 minutes. Roughly 95 out of 100 deliveries took 40 minutes or less, and about 1 in 20 took longer.

The p99 is the 99th percentile. Here it is 75 minutes. Roughly 99 out of 100 deliveries took 75 minutes or less, and about 1 in 100 took longer. That does not make 75 minutes a maximum. Some deliveries can take much longer, and in this example one took 150 minutes. A percentile shows where the slowest slice begins. It does not promise that everything finishes by that time.

Scale it up and the numbers get serious. A service handling one million requests a day with a p99 of 500 milliseconds means roughly ten thousand requests took longer than half a second. One percent sounds small until you count people.

The mean still has a job. The book notes that it is useful for estimating throughput limits, alongside other measurements of how much load a system carries and how much it can handle. It should not be the only number you use to describe what a typical user felt.

## Why the Slow Ones Matter More Than They Look

Percentiles matter most for backend services that get called many times to serve one user request. Take a web page that needs data from seven backend services. The app calls all seven at the same time. The response times come back as 92, 76, 103, 143, 86, 487, and 133 milliseconds. Six of the seven finished in under 150 milliseconds. The user still waits 487, because the page cannot finish until the slowest call comes back. Calling in parallel does not remove the wait. It means you wait for the slowest call instead of the sum of all of them.

![](/images/blog/why-your-average-response-time-is-lying-to-you/fig-04.png)

Picture seven friends at a food court, each ordering from a different counter. Nobody starts eating until the last order is ready. One slow counter delays the whole table.

Now add some probability. Suppose each backend call has a 1 in 100 chance of being slow, meaning slower than its own p99, and the page waits for all seven calls to finish. If we assume the calls are independent, the chance that at least one is slow is about 6.8 percent, roughly 1 in 15 page loads. With 100 calls, the chance climbs to about 63 percent. Look at p95 instead, a 1 in 20 chance per call, and seven calls give about a 30 percent chance that a page load hits at least one slow call.

So a delay that affects about 1 percent of individual calls could affect nearly 7 percent of page loads. The book calls this tail latency amplification.

Real systems can behave differently. Calls often share databases, networks, or other dependencies, so slow calls can show up together. And if a page does not need every response before it renders, one slow call might not delay the user at all. The point still holds. When one request depends on many backend calls, uncommon slowdowns become much more visible. It is why the slow end of a service’s response times matters most to the people who call that service a lot.

## Percentiles as Promises

Teams turn percentiles into targets, and percentiles often show up in both SLOs and SLAs. A service level objective, or SLO, is the performance a team aims to maintain. The book gives an example. An SLO might say the median response time should be under 200 milliseconds and the 99th percentile under 1 second.

Two numbers, because they track different things. The median tracks the typical request. The p99 tracks the slow requests near the tail. Neither one is a hard ceiling, since some requests will still exceed the target. A median target alone says nothing about the slower half of requests, and a p99 target alone says nothing about whether everyday requests feel quick.

A service level agreement, or SLA, is different. It is an agreement with customers about the level of service they will get, and it may spell out consequences if the commitments are missed.

## The Short Version

Measure latency from the client’s side, because a server that only times its own processing can miss the time requests spend waiting. Look at percentiles instead of relying on the average, because the average hides how experiences are spread out. And match the percentile to how the service is used. A service called many times per page deserves a close look at p99, because slow calls add up across the whole request. A service can look healthy in isolation while the page built on top of it feels slow.

That’s day five. Next I want to get into reliability, what it means for a system to keep working correctly while parts of it are failing.

If you have ever watched a dashboard say everything was fine while users said otherwise, I would like to hear what was hiding behind the average.
