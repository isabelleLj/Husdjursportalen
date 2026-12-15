import { useEffect, useState } from "react";
import { getAds } from "../services/adService";
import type { Ad } from "../types/ad";
import { useAuth0 } from "@auth0/auth0-react";

function HomePage() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const {
    isLoading: isAuthLoading,
    isAuthenticated,
    user,
    loginWithRedirect,
    logout,
    getAccessTokenSilently,
  } = useAuth0();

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

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated) {
      return;
    }

    const onboardUser = async () => {
      try {
        const accessToken = await getAccessTokenSilently();

        const response = await fetch("http://localhost:3000/api/users/me", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!response.ok) {
          throw new Error("Kunde inte koppla Auth0-kontot till användaren");
        }

        const linkedUser = await response.json();
        console.log("Användaren är kopplad:", linkedUser);
      } catch (error) {
        console.error("Kunde inte koppla användaren:", error);
      }
    };

    onboardUser();
  }, [isAuthLoading, isAuthenticated, getAccessTokenSilently]);

  return (
    <main>
      <h1>Välkommen till Husdjursportalen!</h1>
      <p>En marknadsplats för hund- och kattprodukter.</p>

      {isAuthLoading ? (
        <p>Kontrollerar inloggning...</p>
      ) : isAuthenticated ? (
        <>
          <p>Inloggad som {user?.email}</p>
          <button
            onClick={() =>
              logout({ logoutParams: { returnTo: window.location.origin } })
            }
          >
            Logga ut
          </button>
        </>
      ) : (
        <button onClick={() => loginWithRedirect()}>
          Logga in / skapa konto
        </button>
      )}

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
