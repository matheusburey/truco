<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="home-view">
    <header class="header">
      <h1 class="title">Truco Paulista Online</h1>
      <p class="subtitle">Play the classic Brazilian card game with friends</p>
    </header>

    <main class="main-content">
      <section class="cta-section">
        <div class="cta-card register-card">
          <h2>New Player?</h2>
          <p>Create an account and start playing</p>
          <RouterLink to="/register" class="cta-button">Get Started</RouterLink>
        </div>

        <div class="cta-card login-card">
          <h2>Welcome Back</h2>
          <p>Sign in to continue your game</p>
          <RouterLink to="/login" class="cta-button">Sign In</RouterLink>
        </div>
      </section>

      <section class="info-section">
        <div class="info-card">
          <h3>How to Play</h3>
          <p>
            Truco is a fast-paced card game for 2 or 4 players. Bid strategically, play your best
            cards, and outsmart your opponents. First to 12 points wins!
          </p>
        </div>

        <div class="info-card">
          <h3>Play Online</h3>
          <p>
            Join rooms with friends using invite codes, or create your own private game. Play in
            real-time with instant card updates.
          </p>
        </div>

        <div class="info-card">
          <h3>Track Stats</h3>
          <p>
            Monitor your performance, view match history, and see how you rank among other players
            in our leaderboard.
          </p>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.home-view {
  min-height: 100vh;
  background-color: #faf9f5;
  display: flex;
  flex-direction: column;
}

.header {
  background: linear-gradient(135deg, #faf9f5 0%, #f5f0e8 100%);
  padding: 96px 32px;
  text-align: center;
  border-bottom: 1px solid #e6dfd8;
}

.title {
  font-family: 'Copernicus', 'Tiempos Headline', serif;
  font-size: 64px;
  font-weight: 400;
  line-height: 1.05;
  letter-spacing: -1.5px;
  color: #141413;
  margin: 0 0 16px 0;
}

.subtitle {
  font-family: 'Inter', sans-serif;
  font-size: 18px;
  font-weight: 400;
  color: #3d3d3a;
  margin: 0;
}

.main-content {
  flex: 1;
  padding: 96px 32px;
}

.cta-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px;
  max-width: 900px;
  margin: 0 auto 96px;
}

.cta-card {
  background: #efe9de;
  border-radius: 12px;
  padding: 48px 32px;
  text-align: center;
  border: 1px solid #e6dfd8;
}

.cta-card h2 {
  font-family: 'Inter', sans-serif;
  font-size: 22px;
  font-weight: 500;
  color: #141413;
  margin: 0 0 12px 0;
}

.cta-card p {
  font-family: 'Inter', sans-serif;
  font-size: 16px;
  color: #3d3d3a;
  margin: 0 0 24px 0;
}

.cta-button {
  display: inline-block;
  background-color: #cc785c;
  color: #ffffff;
  text-decoration: none;
  font-family: 'Inter', sans-serif;
  font-size: 14px;
  font-weight: 500;
  padding: 12px 20px;
  height: 40px;
  border-radius: 8px;
  transition: background-color 0.2s;
  border: none;
  cursor: pointer;
  line-height: 1.4;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.cta-button:hover {
  background-color: #a9583e;
}

.info-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

.info-card {
  background: #ffffff;
  border: 1px solid #e6dfd8;
  border-radius: 12px;
  padding: 32px;
}

.info-card h3 {
  font-family: 'Inter', sans-serif;
  font-size: 18px;
  font-weight: 500;
  color: #141413;
  margin: 0 0 12px 0;
}

.info-card p {
  font-family: 'Inter', sans-serif;
  font-size: 16px;
  color: #3d3d3a;
  line-height: 1.55;
  margin: 0;
}

@media (max-width: 768px) {
  .title {
    font-size: 36px;
  }

  .header {
    padding: 48px 16px;
  }

  .main-content {
    padding: 48px 16px;
  }

  .cta-section {
    grid-template-columns: 1fr;
    gap: 16px;
    margin-bottom: 48px;
  }

  .cta-card {
    padding: 32px 16px;
  }

  .info-section {
    gap: 16px;
  }
}
</style>
