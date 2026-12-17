import { useEffect, useState, type SubmitEvent } from "react";
import {
  createAd,
  getAds,
  getMyAds,
  type SellerAd,
} from "../services/adService";
import type { Ad } from "../types/ad";
import { useAuth0 } from "@auth0/auth0-react";

type CurrentUser = {
  userId: number | string;
  email: string;
  role: string;
  sellerProfileId: number | string | null;
  sellerType: "PRIVATE" | "BUSINESS" | null;
  displayName: string | null;
};

type Category = {
  id: number | string;
  name: string;
};

function HomePage() {
  const [ads, setAds] = useState<Ad[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apiUser, setApiUser] = useState<CurrentUser | null>(null);
  const [sellerType, setSellerType] = useState<"PRIVATE" | "BUSINESS">(
    "PRIVATE",
  );
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [adError, setAdError] = useState<string | null>(null);
  const [isSavingAd, setIsSavingAd] = useState(false);
  const [adSuccess, setAdSuccess] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [myAds, setMyAds] = useState<SellerAd[]>([]);
  const [myAdsError, setMyAdsError] = useState<string | null>(null);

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
    const fetchCategories = async () => {
      try {
        const response = await fetch(
          "http://localhost:3000/api/ads/categories",
        );

        if (!response.ok) {
          throw new Error("Kunde inte hämta kategorierna");
        }

        const data: Category[] = await response.json();
        setCategories(data);
      } catch (error) {
        console.error("Kunde inte hämta kategorierna:", error);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated) {
      return;
    }

    const loadCurrentUser = async () => {
      try {
        const accessToken = await getAccessTokenSilently();

        const onboardingResponse = await fetch(
          "http://localhost:3000/api/users/me",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        );

        if (!onboardingResponse.ok) {
          throw new Error("Kunde inte koppla Auth0-kontot till användaren");
        }

        const profileResponse = await fetch(
          "http://localhost:3000/api/users/me",
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        );

        if (!profileResponse.ok) {
          throw new Error("Kunde inte hämta användarprofilen");
        }

        const currentUser: CurrentUser = await profileResponse.json();
        setApiUser(currentUser);
      } catch (error) {
        console.error("Kunde inte läsa användarprofilen:", error);
      }
    };

    loadCurrentUser();
  }, [isAuthLoading, isAuthenticated, getAccessTokenSilently]);

  useEffect(() => {
    if (isAuthLoading || !isAuthenticated || !apiUser?.sellerProfileId) {
      return;
    }

    const fetchMyAds = async () => {
      try {
        const accessToken = await getAccessTokenSilently();
        if (!accessToken) {
          throw new Error("Kunde inte hämta inloggningstoken");
        }
        const data = await getMyAds(accessToken);
        setMyAds(data);
        setMyAdsError(null);
      } catch (error) {
        setMyAdsError(
          error instanceof Error
            ? error.message
            : "Kunde inte hämta dina annonser",
        );
      }
    };

    fetchMyAds();
  }, [
    isAuthLoading,
    isAuthenticated,
    apiUser?.sellerProfileId,
    getAccessTokenSilently,
  ]);

  const handleSellerProfileSubmit = async (
    event: SubmitEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setProfileError(null);
    setIsSavingProfile(true);

    try {
      const accessToken = await getAccessTokenSilently();

      const response = await fetch(
        "http://localhost:3000/api/users/me/seller-profile",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(Object.fromEntries(formData.entries())),
        },
      );

      const createdProfile: CurrentUser = await response.json();

      if (!response.ok) {
        throw new Error("Kunde inte skapa säljarprofilen");
      }

      setApiUser(createdProfile);
    } catch (error) {
      setProfileError(
        error instanceof Error
          ? error.message
          : "Kunde inte skapa säljarprofilen",
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleAdSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;

    const formData = new FormData(event.currentTarget);
    setAdError(null);
    setAdSuccess(null);
    setIsSavingAd(true);

    try {
      const accessToken = await getAccessTokenSilently();
      if (!accessToken) {
        throw new Error("Kunde inte hämta inloggningstoken");
      }

      await createAd(
        {
          categoryId: Number(formData.get("categoryId")),
          title: String(formData.get("title") ?? ""),
          description: String(formData.get("description") ?? ""),
          price: Number(formData.get("price")),
          condition: String(formData.get("condition")) as
            | "NEW"
            | "LIKE_NEW"
            | "GOOD"
            | "USED"
            | "WORN",
          negotiable: formData.get("negotiable") === "on",
        },
        accessToken,
      );

      const updatedAds = await getMyAds(accessToken);
      setMyAds(updatedAds);

      form.reset();
      setAdSuccess("Annonsutkastet har sparats.");
    } catch (error) {
      setAdError(
        error instanceof Error ? error.message : "Kunde inte skapa annonsen",
      );
    } finally {
      setIsSavingAd(false);
    }
  };

  return (
    <main className="page-shell">
      <h1>Välkommen till Husdjursportalen!</h1>
      <p>En marknadsplats för hund- och kattprodukter.</p>

      {isAuthLoading ? (
        <p>Kontrollerar inloggning...</p>
      ) : isAuthenticated ? (
        <>
          <p>Inloggad som {user?.email}</p>
          {apiUser && (
            <>
              <p>Profil från portalen: {apiUser.email}</p>
              <p>Roll: {apiUser.role}</p>
              <p>Säljartyp: {apiUser.sellerType ?? "Inte angiven"}</p>
            </>
          )}

          {apiUser && !apiUser.sellerProfileId && (
            <form className="panel" onSubmit={handleSellerProfileSubmit}>
              <h2>Skapa säljarprofil</h2>

              <label>
                Säljartyp
                <select
                  name="sellerType"
                  value={sellerType}
                  onChange={(event) =>
                    setSellerType(event.target.value as "PRIVATE" | "BUSINESS")
                  }
                >
                  <option value="PRIVATE">Privatperson</option>
                  <option value="BUSINESS">Företag</option>
                </select>
              </label>

              <label>
                Visningsnamn
                <input name="displayName" required maxLength={100} />
              </label>

              {sellerType === "BUSINESS" && (
                <>
                  <label>
                    Företagsnamn
                    <input name="companyName" required maxLength={255} />
                  </label>

                  <label>
                    Organisationsnummer
                    <input name="organizationNumber" required maxLength={50} />
                  </label>

                  <label>
                    Företagets e-post
                    <input name="businessEmail" type="email" maxLength={255} />
                  </label>

                  <label>
                    Företagsadress
                    <input name="businessAddress" maxLength={255} />
                  </label>
                </>
              )}

              {profileError && <p role="alert">{profileError}</p>}

              <button type="submit" disabled={isSavingProfile}>
                {isSavingProfile ? "Sparar..." : "Skapa säljarprofil"}
              </button>
            </form>
          )}

          {apiUser?.sellerProfileId && (
            <form className="panel" onSubmit={handleAdSubmit}>
              <h2>Skapa annonsutkast</h2>

              <label>
                Kategori
                <select name="categoryId" required>
                  <option value="">Välj kategori</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Titel
                <input name="title" required maxLength={150} />
              </label>

              <label>
                Beskrivning
                <textarea name="description" required />
              </label>

              <label>
                Pris i kronor
                <input
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                />
              </label>

              <label>
                Skick
                <select name="condition" required>
                  <option value="NEW">Ny</option>
                  <option value="LIKE_NEW">Nästan nyskick</option>
                  <option value="GOOD">Bra</option>
                  <option value="USED">Använd</option>
                  <option value="WORN">Sliten</option>
                </select>
              </label>

              <label>
                <input name="negotiable" type="checkbox" />
                Priset kan diskuteras
              </label>
              {adSuccess && <p role="status">{adSuccess}</p>}
              {adError && <p role="alert">{adError}</p>}

              <button type="submit" disabled={isSavingAd}>
                {isSavingAd ? "Sparar..." : "Skapa annonsutkast"}
              </button>
            </form>
          )}

          {apiUser?.sellerProfileId && (
            <section className="panel">
              <h2>Mina annonser</h2>

              {myAdsError && <p role="alert">{myAdsError}</p>}

              {!myAdsError && myAds.length === 0 && (
                <p>Du har inga annonser ännu.</p>
              )}

              {myAds.map((ad) => (
                <article key={ad.id}>
                  <h3>{ad.title}</h3>
                  <p>Pris: {ad.price} kr</p>
                  <p>Kategori: {ad.category}</p>
                  <p>Skick: {ad.condition}</p>
                  <p>Status: {ad.status}</p>
                </article>
              ))}
            </section>
          )}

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

      <section className="panel">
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
