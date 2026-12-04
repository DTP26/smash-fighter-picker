How to visit: Can be ran locally via 'npm start'

How it works: 

server.js: hosts the site via a Render connection URl and stores the function/query for grabbing fighter data from a Neon database

index.html: Shows a survey of numerous questions that can be used to determine what fighters are best for the player

app.js: Handles dynamic video loading for the multi select attributes, collects the users responses, and calculates the best fighter options, and then sends the results to results.html
matchups.js: Handles showcasing and updating the matchup grid, as well as sending matchup requests to app.js

results.html: Orders all the characters based on how well they match the user's requirements and elaborates on the character's accuracy per request.
<img width="740" height="580" alt="results_preview" src="https://github.com/user-attachments/assets/5a6f6283-d285-457d-8819-da449fdbb58c" />

faq.htmll: Simple page that displays some commonly asked questions with their answers.
