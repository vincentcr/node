const https = require('https');

// NHL API endpoint - using the official NHL stats API
// Game type 'P' = Playoffs, 'R' = Regular season

function fetchData(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function getPlayoffGames(startYear, endYear) {
  const teamGameCounts = {};

  console.log(`Fetching NHL playoff games from ${startYear} to ${endYear}...\n`);

  for (let year = startYear; year <= endYear; year++) {
    // NHL season spans two calendar years (e.g., 2010-2011 season)
    const seasonStart = `${year}-09-01`;
    const seasonEnd = `${year + 1}-07-01`;

    const url = `https://statsapi.web.nhl.com/api/v1/schedule?startDate=${seasonStart}&endDate=${seasonEnd}&gameType=P`;

    try {
      console.log(`Fetching ${year}-${year + 1} season playoffs...`);
      const data = await fetchData(url);

      if (!data.dates || data.dates.length === 0) {
        console.log(`  No playoff games found for ${year}-${year + 1} season`);
        continue;
      }

      let seasonGameCount = 0;

      // Process each date's games
      data.dates.forEach(date => {
        date.games.forEach(game => {
          seasonGameCount++;

          // Count game for home team
          const homeTeam = game.teams.home.team.name;
          teamGameCounts[homeTeam] = (teamGameCounts[homeTeam] || 0) + 1;

          // Count game for away team
          const awayTeam = game.teams.away.team.name;
          teamGameCounts[awayTeam] = (teamGameCounts[awayTeam] || 0) + 1;
        });
      });

      console.log(`  Found ${seasonGameCount} playoff games`);

      // Small delay to avoid hammering the API
      await new Promise(resolve => setTimeout(resolve, 500));

    } catch (error) {
      console.error(`Error fetching data for ${year}-${year + 1}:`, error.message);
    }
  }

  return teamGameCounts;
}

async function main() {
  const currentYear = new Date().getFullYear();
  const startYear = 2010;

  // Fetch playoff games from 2010-2011 season to current
  const teamCounts = await getPlayoffGames(startYear, currentYear);

  // Convert to array and sort by game count
  const sortedTeams = Object.entries(teamCounts)
    .map(([team, count]) => ({ team, games: count }))
    .sort((a, b) => b.games - a.games);

  // Display results
  console.log('\n' + '='.repeat(60));
  console.log('NHL PLAYOFF GAMES ANALYSIS (2010-2025)');
  console.log('='.repeat(60));
  console.log('\nTop 10 Teams by Number of Playoff Games:\n');

  sortedTeams.slice(0, 10).forEach((item, index) => {
    console.log(`${String(index + 1).padStart(2)}. ${item.team.padEnd(30)} ${item.games} games`);
  });

  console.log('\n' + '='.repeat(60));
  console.log(`\nTotal teams: ${sortedTeams.length}`);
  console.log(`Total playoff games analyzed: ${sortedTeams.reduce((sum, t) => sum + t.games, 0) / 2}`);
  console.log('(Each game is counted twice - once per team)\n');
}

main().catch(console.error);
