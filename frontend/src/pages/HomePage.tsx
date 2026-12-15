import { useEffect, useState } from "react";
import { getAds } from "../services/adService";
import type { Ad } from "../types/ad";

function HomePage() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAds = async () => {
      try {
        const data = await getAds();
        setAds(data);
      } catch (error) {
        console.error("Kunde inte hämta annonserna:", error);
        setError("Det gick inte att hämta annonserna. Försök igen senare");
      } finally {
        setIsLoading(false);
      }
    };

    fetchAds();
  }, []);

  return (
    <main>
      <h1>Välkommen till Husdjursportalen!</h1>
      <p>En marknadsplats för hund- och kattprodukter.</p>

      <section>
        <h2>Senaste annonserna</h2>

        {isLoading && <p>Annonserna laddas..</p>}

        {error && <p>{error}</p>}
        {!isLoading && !error && ads.length === 0 && (
          <p>Det finns inga annonser ännu.</p>
        )}

        {!isLoading &&
          ads.map((ad) => (
            <article key={ad.id}>
              <h3>{ad.title}</h3>
              <p>Pris: {ad.price} kr</p>
              <p>Kategori: {ad.category}</p>
              <p>Skick: {ad.condition}</p>
            </article>
          ))}
      </section>
    </main>
  );
}

export default HomePage;
