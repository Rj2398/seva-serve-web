'use client'
import { globalServerRequest } from '@/actions/globalApi'
import DeleteAddressModal from '@/components/modals/Address/DeleteAddressModal'
import NewAddressModal from '@/components/modals/Address/NewAddressModal'
import { MdOutlineShareLocation } from "react-icons/md";
import { useRouter } from 'next/navigation'
import React, { useState, useEffect } from 'react'
import toast from 'react-hot-toast'

const INITIAL_ADDRESSES = [
  {
    id: 1,
    type: 'Home',
    flat: '2118',
    floor: '2nd Floor',
    area: 'Thornridge Cir. Syracuse',
    landmark: 'Near Central Park',
    fullAddress: '2118, 2nd Floor, Thornridge Cir. Syracuse, Connecticut 35624',
    icon: 'images/saved-addresses/1.svg'
  },
  {
    id: 2,
    type: 'Office',
    flat: '4517',
    floor: '',
    area: 'Washington Ave. Manchester',
    landmark: 'Opposite Metro Station',
    fullAddress: '4517, Washington Ave. Manchester, Kentucky 39495',
    icon: 'images/saved-addresses/2.svg'
  }
];


interface addressprops {
  addressData: any
}


const SavedAddress = ({ addressData }: addressprops) => {
  const router = useRouter();
  const [addresses, setAddresses] = useState<any[]>(addressData || []);
  const [selectedAddress, setSelectedAddress] = useState<any>(null);

  useEffect(() => {
    if (addressData && Array.isArray(addressData)) {
      setAddresses(addressData);
    }
  }, [addressData]);
  const handleSaveOrUpdate = (newData: any) => {
    const finalData = {
      ...newData,
      icon: newData.type === 'Home' ? 'images/saved-addresses/1.svg' :
        newData.type === 'Office' ? 'images/saved-addresses/2.svg' :
          'images/saved-addresses/3.svg',
      address: `${newData.flat}${newData.floor ? ', ' + newData.floor : ''}, ${newData.area}`
    };

    const exists = addresses.find((a: any) => a.id === finalData.id);

    let updatedList;
    if (exists) {
      updatedList = addresses.map((a: any) => a.id === finalData.id ? finalData : a);
    } else {
      updatedList = [...addresses, finalData];
    }
    setAddresses(updatedList);
    setSelectedAddress(null);
  };



  const handleDelete = (id: any) => {
    setAddresses(addresses.filter((a: any) => a.id !== id));
    setSelectedAddress(null);
  };

  const makeDefaultAddress = async (id: any) => {

    const response = await globalServerRequest({
      endpoint: `profile/address/default/${id}`,
      method: "PUT",
    })
    console.log(response, "resssss")
    if (response?.success) {
      toast.success("Address marked as default successfully");

      const item = addresses.find((a: any) => a.id === id);
      if (item && typeof window !== 'undefined') {
        const displayFlat = item.flat || item.flat_house_building || '';
        const displayFloor = item.floor || '';
        const displayArea = item.area || item.area_sector_locality || '';
        const formattedAddress = `${displayFlat}${displayFloor ? ', ' + displayFloor : ''}, ${displayArea}`;

        localStorage.setItem('homeUserData', formattedAddress);
        window.dispatchEvent(new Event("loginStatusChanged"));
      }

      const getResponse = await globalServerRequest({
        endpoint: "profile/address",
        method: "GET",
      });
      if (getResponse?.success) {
        const data = getResponse?.data?.data || getResponse?.data;
        setAddresses(Array.isArray(data) ? data : []);
      }
    } else {
      toast.error("Failed to set address as default");
    }
  };

  return (
    <>
      <main>
        <div className="container home-wraper my-profile">
          <section>
            <div className="container">
              <div className="row">
                <div className="col-lg-12">
                  <div className="browse-wrp">
                    <div className="browse-ctg-head my-con-head">
                      <h2 className="sub-cate-page">
                        <a href="#" onClick={(e) => { e.preventDefault(); router.back(); }}>
                          <img src="images/home/left-arrow.svg" alt="" /></a>
                        Saved Address
                      </h2>
                      <a type="button" data-bs-target="#add-address-popup" data-bs-toggle="modal" className="primary-cta"><i
                        className="fa-solid fa-plus"></i> Add New Address</a>
                    </div>
                    <div className="saved-addresses-wrp">
                      <h3>Your Saved Addresses</h3>
                      {/* {addresses.map((item: any) => {
                        const displayType = item.type || item.label || "Home";
                        const displayFlat = item.flat || item.flat_house_building || "";
                        const displayFloor = item.floor || "";
                        const displayArea = item.area || item.area_sector_locality || "";
                        const displayLandmark = item.landmark || item.nearby_landmark || "";

                        const displayIcon =
                          displayType?.toLowerCase() === "home" ? (
                            <img
                              src="/images/saved-addresses/1.svg"
                              alt="Home"
                              width={24}
                              height={24}
                            />
                          ) : displayType?.toLowerCase() === "office" ? (
                            <img
                              src="/images/saved-addresses/2.svg"
                              alt="Office"
                              width={24}
                              height={24}
                            />
                          ) : (
                            <MdOutlineShareLocation size={24} />
                          );
                        return (
                          <div className="saved-addresses-in" key={item.id}>
                            <div className="saved-addresses-icon">
                              {displayIcon}
                            </div>
                            <div className="saved-addresses-data">
                              <h4>{displayType}</h4>
                              <p style={{ lineHeight: '1.4' }}>
                                <strong>{displayFlat}</strong>{displayFloor ? `, ${displayFloor}` : ''} <br />
                                <span style={{ fontSize: '0.9em', opacity: '0.8' }}>
                                  {displayArea} {displayLandmark && `(Near ${displayLandmark})`}
                                </span>
                              </p>
                            </div>
                            <div className="saved-addresses-cta">
                              {!item.is_default ? <a type="button" className="primary-cta" onClick={() => makeDefaultAddress(item.id)}><i
                              ></i> Set as default</a> :
                                <a type="button" style={{ background: '#363636', border: "1px solid    #363636", color: "#fff", cursor: "not-allowed", borderRadius: '20px', width: 'fit-content', padding: '3px 15px' }}><i
                                ></i> Default</a>
                              }
                              <button
                                type="button"
                                data-bs-target="#add-address-popup"
                                data-bs-toggle="modal"
                                onClick={() => setSelectedAddress(item)}
                              >
                                <img src="images/saved-addresses/edit.svg" alt="Edit" />
                              </button>
                              <button
                                type="button"
                                data-bs-target="#delete-address-popup"
                                data-bs-toggle="modal"
                                onClick={() => setSelectedAddress(item)}
                              >
                                <img src="images/saved-addresses/delete.svg" alt="Delete" />
                              </button>
                            </div>
                          </div>
                        );
                      })} */}

                      {addresses.map((item: any) => {
                        const displayType = item.type || item.label || "Home";

                        const displayAddress = [
                          item.flat || item.flat_house_building,
                          item.floor,
                          item.area || item.area_sector_locality,
                          item.landmark || item.nearby_landmark
                            ? `Near ${item.landmark || item.nearby_landmark}`
                            : "",
                          item.city,
                          item.state_name,
                          item.zip,
                        ]
                          .filter(Boolean)
                          .join(", ");

                        const displayIcon =
                          displayType?.toLowerCase() === "home" ? (
                            <img
                              src="/images/saved-addresses/1.svg"
                              alt="Home"
                              width={24}
                              height={24}
                            />
                          ) : displayType?.toLowerCase() === "office" ? (
                            <img
                              src="/images/saved-addresses/2.svg"
                              alt="Office"
                              width={24}
                              height={24}
                            />
                          ) : (
                            <MdOutlineShareLocation size={24} />
                          );

                        return (
                          <div className="saved-addresses-in" key={item.id}>
                            <div className="saved-addresses-icon">
                              {displayIcon}
                            </div>

                            <div className="saved-addresses-data">
                              <h4>{displayType?.charAt(0).toUpperCase() + displayType?.slice(1)}</h4>

                              <p style={{ lineHeight: "1.4" }}>
                                {displayAddress}
                              </p>
                            </div>

                            <div className="saved-addresses-cta">
                              {!item.is_default ? (
                                <a
                                  type="button"
                                  className="primary-cta"
                                  onClick={() => makeDefaultAddress(item.id)}
                                >
                                  <i></i> Set as default
                                </a>
                              ) : (
                                <a
                                  type="button"
                                  style={{
                                    background: "#363636",
                                    border: "1px solid #363636",
                                    color: "#fff",
                                    cursor: "not-allowed",
                                    borderRadius: "20px",
                                    width: "fit-content",
                                    padding: "3px 15px",
                                  }}
                                >
                                  <i></i> Default
                                </a>
                              )}

                              <button
                                type="button"
                                data-bs-target="#add-address-popup"
                                data-bs-toggle="modal"
                                onClick={() => setSelectedAddress(item)}
                              >
                                <img src="images/saved-addresses/edit.svg" alt="Edit" />
                              </button>

                              <button
                                type="button"
                                data-bs-target="#delete-address-popup"
                                data-bs-toggle="modal"
                                onClick={() => setSelectedAddress(item)}
                              >
                                <img src="images/saved-addresses/delete.svg" alt="Delete" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {addresses.length === 0 && <p className="text-center py-4">No saved addresses found.</p>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
      <NewAddressModal
        selectedAddress={selectedAddress}
        onSave={handleSaveOrUpdate}
        onClose={() => setSelectedAddress(null)}
      />
      <DeleteAddressModal
        selectedAddress={selectedAddress}
        onDelete={handleDelete}
        onClose={() => setSelectedAddress(null)}
      />
    </>
  )
}

export default SavedAddress
