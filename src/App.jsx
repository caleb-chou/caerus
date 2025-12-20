import { useState } from 'react'

import PlayingCard from './PlayingCard.jsx';
import BlackjackTable from './BlackjackTable.jsx';

function App() {
  return (
    <div>
      {/* <PlayingCard
        rank="A"
        suit="♠"
        isFlipped={flipped1}
        onClick={() => setFlipped1(!flipped1)}
      />
      <PlayingCard
        rank="K"
        suit="♥"
        isFlipped={flipped2}
        onClick={() => setFlipped2(!flipped2)}
      />
      <PlayingCard
        rank="7"
        suit="♦"
        isFlipped={flipped3}
        onClick={() => setFlipped3(!flipped3)}
      />
      <PlayingCard
        rank="Q"
        suit="♣"
        isFlipped={flipped4}
        onClick={() => setFlipped4(!flipped4)}
      /> */}
      <BlackjackTable />
    </div>
  );

}

export default App
