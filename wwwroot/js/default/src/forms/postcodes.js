(function () {
    angular.module('River').controller('postcodesDirectoryCtrl', postcodesDirectoryCtrl);

    postcodesDirectoryCtrl.$inject = ['$filter', '$scope', '$http', '$q'];

    function postcodesDirectoryCtrl($filter, $scope, $http, $q) {
        var vm = this;
        vm.ENHANCED_POSTCODE_PRICE = 80; //consider putting this against each postcode in Listings

        vm.togglePostcodes = togglePostcodes;
        vm.clearPostcode = clearPostcode;
        vm.purchase = purchase;
        vm.goToCart = goToCart;
        vm.ToggleEnhanced = toggleEnhanced;
        vm.Branches = [];
        vm.AvaliablePostcodes = [];
        vm.BranchAvaliablePostcodes = [];
        vm.PurchasedPostcodes = [];
        vm.CartPostcodes = [];
        vm.SelectedPostcodes = {};
        vm.SelectedPostcodesPurchased = [];
        vm.CurrentMonthInText = "";
        vm.CurrentMonthInValue = 0;
        defaultBranch = {
            "entryId": null
        }
        vm.currentEntryId = '';
        var cart = CartService();

        function activate() {
            showMessageOverlay('Loading Postcodes ...');
            getMemberProfile()
                .then(function (response) {
                    if (response.data.branches) {
                        if (typeof response.data.branches === 'object' && !Array.isArray(response.data.branches)) {
                            Object.values(response.data.branches).forEach(function (branch) {
                                loadBranch(branch).then((data) => {
                                    branch.membershipNumber = data.data.membershipNumber;
                                    vm.Branches.push(branch);
                                })
                            });
                            vm.Branches.unshift({ entryId: response.data.entryId, companyName: response.data.companyName, membershipId: response.data.companyAdddressCity });
                        } else if (Array.isArray(response.data.branches)) {
                            response.data.branches.forEach(function (branch) {
                                loadBranch(branch).then((data) => {
                                    branch.membershipNumber = data.data.membershipNumber;
                                    vm.Branches.push(branch);
                                })

                            });
                            vm.Branches.splice(0, 0, { entryId: response.data.entryId, companyName: response.data.companyName, membershipId: response.data.companyAdddressCity });
                        }
                    } else {
                        vm.Branches.push({ entryId: response.data.entryId, companyName: response.data.companyName });
                    }

                }, function (response) {
                    vm.ContentLoadingMessage = response.data;
                })
                .then(() => {
                    return getAllPostcodes();
                })
                .then(() => {
                    return getCartPostCodes();
                })
                .then(() => {
                    return getPurchasedPostcodes(vm.Branches[0].entryId);
                })
                .finally(() => {
                    vm.SelectedBranch = vm.Branches[0];
                    hideMessageOverlay();
                })

            currentMonthInText();
            currentMonthInValue();
        }

        function getPurchasedPostcodes(entryId) {
            showMessageOverlay("Loading...");
            return $http.get('/api/pca-directory/branch-purchased-postcodes' + (entryId ? '?entryId=' + entryId : ''))
                .then(function (response) {
                    if (response.data.length > 0) {
                        vm.PurchasedPostcodes = response.data;
                        vm.currentEntryId = entryId;

                    } else {
                        vm.PurchasedPostcodes.length = 0;
                    }

                    hideMessageOverlay();
                })
        }

        function loadBranch(branch) {
            return $http.get('/api/pca-directory/branch-member-data' + (branch.entryId ? '?entryId=' + branch.entryId : ''));
        }

        function loadBranchPurchasePostcodes(entryId) {
            vm.BranchAvaliablePostcodes = angular.extend([], vm.AvaliablePostcodes);

            var selectedPostcodeLength = Object.keys(vm.SelectedPostcodes).length;
            if (selectedPostcodeLength > 0) {
                if (vm.SelectedPostcodes[entryId]) {
                    angular.forEach(vm.SelectedPostcodes[entryId].postcodes, function (code) {
                        let selectPostcode = $filter('filter')(vm.BranchAvaliablePostcodes, (item) => {
                            return item.placeName.trim() == code.placeName.trim();
                        })[0];
                        if (!selectPostcode) {
                            return;
                        }
                        debugger;
                        selectPostcode.isChecked = true;
                        selectPostcode.checked = true;
                        selectPostcode.PurchasePrice = selectPostcode.checked ? selectPostcode.unitPrice : 0;

                        if (code.enhanced) {
                            selectPostcode.isEnhanced = true;
                            selectPostcode.enhanced = true;
                            selectPostcode.EnhancedPrice = vm.ENHANCED_POSTCODE_PRICE;
                        }
                    });
                }
            }

            vm.PurchasedPostcodes.length = 0;
            showMessageOverlay("Loading...");
            return $http.get('/api/pca-directory/branch-purchased-postcodes' + (entryId ? '?entryId=' + entryId : ''))
                .then(function (response) {
                    if (response.data.length > 0) {
                        vm.PurchasedPostcodes = angular.extend([], response.data);
                        vm.currentEntryId = entryId;
                        debugger;

                        angular.forEach(vm.PurchasedPostcodes, function (code) {
                            debugger;
                            let foundPostcode = $filter('filter')(vm.BranchAvaliablePostcodes, (item) => {
                                return item.postcode.trim() == code.placeName.trim();
                            })[0];

                            if (!foundPostcode) {
                                return;
                            }

                            foundPostcode.isPurchased = true;
                            foundPostcode.isChecked = true;
                            foundPostcode.PurchasePrice = foundPostcode.checked ? foundPostcode.unitPrice : 0;

                            if (code.enhanced) {
                                foundPostcode.isEnhanced = true;
                                foundPostcode.isPurchasedAndIsEnhanced = true;
                            }

                        });

                        getAllPostcodes();
                    }

                    hideMessageOverlay();
                });
        }

        function getMemberProfile() {

            return $http.get('/api/pca-directory/member-listing');

        }

        function getAllPostcodes() {
            vm.AvaliablePostcodes.length = 0;
            return $http.get('/api/pca-directory/all-postcodes')
                .then(function (response) {

                    angular.forEach(response.data, function (item) {
                        item.isChecked = false;
                        item.isEnhanced = false;
                        item.isPurchasedAndIsEnhanced = false;
                    });
                    vm.AvaliablePostcodes = angular.extend([], response.data);
                });
        }

        function getCartPostCodes() {
            return cart.getCartItems()
                .then(function (response) {
                    if (response && response.itemId > 0) {
                        debugger;
                        let cartItem = response;
                        let postcodesOptionFromCart;

                        // Check if the string contains ';'
                        if (cartItem.referenceId !== null && cartItem.referenceId.includes(';')) {
                            postcodesOptionFromCart = cartItem.referenceId.split(';');
                        } else {
                            postcodesOptionFromCart = [cartItem.referenceId]; // Use the whole string as a single element in an array
                        }

                        for (var j in postcodesOptionFromCart) {
                            foundCartItem = postcodesOptionFromCart[j];
                            if (!foundCartItem) {
                                continue;
                            }
                            let options = foundCartItem.split('|');
                            let branchId = options[0];
                            let postcodes = options[1].split(',');

                            let currentBranch = $filter('filter')(vm.Branches, (branch) => {
                                return branch.entryId === branchId;
                            })[0];

                            if (!currentBranch) {
                                continue;
                            }

                            let postcodesForCurrentBranch = [];

                            for (var j in postcodes) {
                                let postcodeInCart = postcodes[j].split(':');

                                let postcode = $filter('filter')(vm.AvaliablePostcodes, (obj) => {
                                    return obj.placeName === postcodeInCart[0];
                                })[0];

                                if (!postcode) {
                                    continue;
                                }

                                let branchPostcode = angular.extend({}, postcode);
                                branchPostcode.checked = true;
                                branchPostcode.enhanced = postcodeInCart[1] === '1';

                                branchPostcode.isChecked = true;
                                branchPostcode.PurchasePrice = branchPostcode.unitPrice;


                                if (branchPostcode.enhanced) {
                                    branchPostcode.isEnhanced = true;
                                    branchPostcode.enhanced = true;
                                    branchPostcode.EnhancedPrice = vm.ENHANCED_POSTCODE_PRICE;
                                }

                                postcodesForCurrentBranch.push(branchPostcode);

                            }
                            vm.SelectedPostcodes[currentBranch.entryId] = {
                                companyName: currentBranch.companyName,
                                postcodes: angular.extend([], postcodesForCurrentBranch),
                                cartItem: cartItem
                            };
                        }
                        calculateTotal();
                    }

                });
        }

        function deletePurchasedPostCodes(postcode) {
            var entryId = vm.currentEntryId;
            debugger;
            return $http.post('/api/pca-directory/delete-postcode/' + postcode.postcode + '/' + entryId)
                .then(function (response) {
                    loadBranchPurchasePostcodes(entryId);
                });
        }

        function clearPostcode(postcode) {

            Swal.fire({
                title: 'Are you happy to continue?',
                text: "This will remove this purchased postcode from your listing, meaning you will not display within this postcode area!",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Yes, delete it!'
            }).then((result) => {
                if (result.isConfirmed) {
                    debugger;
                    let deletePurchasedPostCodeRequest = deletePurchasedPostCodes(postcode);
                    Swal.fire(
                        'Deleted!',
                        'Postcode is deleted!',
                        'success'
                    )
                } else {
                    Swal.fire(
                        'Cancelled!',
                        'Postcode is safe!',
                        'error'
                    )
                }
            })
        }

        function togglePostcodes(postcode, selected) {
            let returnedPostcode = $filter('filter')(vm.BranchAvaliablePostcodes, function (obj) {
                return obj.postcode === postcode.postcode;
            })[0];

            returnedPostcode.checked = !returnedPostcode.checked;
            returnedPostcode.PurchasePrice = returnedPostcode.checked ? returnedPostcode.unitPrice : 0;

            let postcodesForCurrentBranch = $filter('filter')(vm.BranchAvaliablePostcodes, function (obj) {
                return obj.checked == true || obj.enhanced == true;
            });

            vm.SelectedPostcodes[vm.SelectedBranch.entryId] = {
                companyName: vm.SelectedBranch.companyName,
                postcodes: angular.extend([], postcodesForCurrentBranch),
                cartItem: vm.SelectedPostcodes[vm.SelectedBranch.entryId] && vm.SelectedPostcodes[vm.SelectedBranch.entryId].cartItem ? vm.SelectedPostcodes[vm.SelectedBranch.entryId].cartItem : null
            };

            calculateTotal();
            purchase();
        }

        function toggleEnhanced(postcode) {

            let returnedAvaliablePostcode = $filter('filter')(vm.BranchAvaliablePostcodes, (obj) => {
                return obj.postcode === postcode.postcode;
            })[0];

            if (!returnedAvaliablePostcode) {
                return;
            }

            returnedAvaliablePostcode.enhanced = !returnedAvaliablePostcode.enhanced;
            returnedAvaliablePostcode.EnhancedPrice = returnedAvaliablePostcode.enhanced ? vm.ENHANCED_POSTCODE_PRICE : 0;

            let postcodesForCurrentBranch = $filter('filter')(vm.BranchAvaliablePostcodes, function (obj) {
                return obj.checked == true || obj.enhanced == true;
            });

            vm.SelectedPostcodes[vm.SelectedBranch.entryId] = {
                companyName: vm.SelectedBranch.companyName,
                postcodes: angular.extend([], postcodesForCurrentBranch),
                cartItem: vm.SelectedPostcodes[vm.SelectedBranch.entryId] && vm.SelectedPostcodes[vm.SelectedBranch.entryId].cartItem ? vm.SelectedPostcodes[vm.SelectedBranch.entryId].cartItem : null
            };

            calculateTotal();
            purchase();
        }

        function calculateTotal() {
            debugger;
            vm.totalCost = 0;
            vm.prorataCost = 0;
            vm.vat = 0;
            let monthInValue = currentMonthInValue();
            vm.CurrentMonthInText = currentMonthInText();
            vm.Branches.forEach((branch) => {
                if (!vm.SelectedPostcodes[branch.entryId] || !vm.SelectedPostcodes[branch.entryId].postcodes) {
                    return;
                }
                vm.SelectedPostcodes[branch.entryId].postcodes.forEach((postcode) => {
                    vm.totalCost += (postcode.PurchasePrice + (postcode.EnhancedPrice ?? 0));

                });
                vm.vat = calculateVat(vm.totalCost, 20);
                vm.prorataCost = (vm.totalCost / 12) * monthInValue;

                //vm.AvaliablePostcodes.total = vm.totalCost;
            });

        }

        function currentMonthInValue() {
            var currentDate = new Date();
            var currentMonth = currentDate.getMonth() + 1;

            var remainingMonth = 12 - currentMonth;

            return remainingMonth;
        }

        function currentMonthInText() {
            var currentDate = new Date();
            var options = { month: 'long' };
            var currentMonth = currentDate.toLocaleString('en-GB', options);

            return "Cost from " + currentMonth + " - December";
        }

        function calculateVat(num, per) {
            return (num / 100) * per;
        }

        function purchase() {
            let purchaseCartItem = [];
            let grandTotal = 0;
            let cartDescription = '';
            let cartItemOptions = '';
            vm.Branches.forEach((branch) => {
                if (!vm.SelectedPostcodes[branch.entryId] || !vm.SelectedPostcodes[branch.entryId].postcodes) {
                    return;
                }

                let lineTotal = 0;
                let postcodeList = branch.companyName + ' : ';
                let itemOptions = branch.entryId + '|';

                for (var i in vm.SelectedPostcodes[branch.entryId].postcodes) {
                    let postcode = vm.SelectedPostcodes[branch.entryId].postcodes[i];
                    let itemCost = (postcode.PurchasePrice + (postcode.EnhancedPrice ?? 0));
                    lineTotal += itemCost;
                    postcodeList += (i == 0 ? '' : ',') + postcode.placeName + (postcode.enhanced ? '(E)' : '');
                    itemOptions += (i == 0 ? '' : ',') + postcode.placeName + (postcode.enhanced ? ':1' : ':0');
                }

                grandTotal += lineTotal;
                cartDescription += postcodeList + '\n\r';
                cartItemOptions += itemOptions + ';';

            });
            let prorataTotal = prorata(grandTotal);
            //if (branchCartItem) {
            //   // cartService.deleteItem(branchCartItem)
            //        .then(() => {
            //            if (grandTotal > 0) {
            //                /* purchaseCartItem.push(new CartItem(1, 1, itemType, cartDescription + " " + prorataTotal.period, prorataTotal.value, 0.2, 1, 0, 0, false, cartItemOptions));*/
            //               purchaseItem.push
            //                cartService.addItemsToCart(purchaseCartItem);
            //            }
            //        });
            //} else {
            //    if (grandTotal > 0) {
            //        purchaseCartItem.push(new CartItem(1, 1, itemType, cartDescription + " " + prorataTotal.period, prorataTotal.value, 0.2, 1, 0, 0, false, cartItemOptions));
            //        cartService.addItemsToCart(purchaseCartItem);
            //    }
            //}

            if (grandTotal > 0) {
                cart.getCartItems().then((cartItems) => {
                    debugger;
                    var cartData = {
                        taxRate: 20,
                        title: cartDescription,
                        price: prorataTotal.value,
                        cartItemOptions: cartItemOptions
                    };

                    if (cartItems && cartItems.itemId > 0) {
                        cart.updateCartItem(cartData); // Update if items exist in the cart
                    } else {
                        cart.addToCart(cartData); // Add new item if the cart is empty
                    }
                }).catch((error) => {
                    console.error("Error fetching cart items:", error);
                });
            } else {
                cart.removeFromCart();
            }



            //window.location.href = '/cart';


        }

        function prorata(grandTotal) {
            let monthInText = currentMonthInText();
            let monthInValue = currentMonthInValue();
            var prorataValue = (grandTotal / 12) * monthInValue;

            return { value: prorataValue, period: monthInText, month: monthInValue };
        }

        function goToCart() {
            return location.href = '/cart';
        }

        function CartService() {
            var cartItems = []; // Example cart items array

            return {
                addToCart: addToCart,
                removeFromCart: removeFromCart,
                getCartItems: getCartItems,
                updateCartItem: updateCartItem
            };

            function addToCart(item) {
                console.log('Adding item to cart:', item);
                $http.post('/api/pca-cart/add-to-cart', item)
                    .then(function (response) {
                        console.log(response)
                    });

            }

            function removeFromCart() {
                console.log('Removing item from cart:');
                $http.get('/api/pca-cart/delete');
            }

            function getCartItems() {
                return $http.get('/api/pca-cart/get-cart-item')
                    .then(function (response) {
                        return response.data;
                    }, function (err) {

                    });

            }

            function updateCartItem(item) {
                console.log('Updating item to cart:', item);
                $http.post('/api/pca-cart/update-cart', item)
                    .then(function (response) {
                        console.log(response)
                    });
            }
        }

        $scope.$watch('vm.SelectedBranch', function (data, oldData) {

            if (!data) {
                return;
            }
            if (oldData && data.entryId === oldData.entryId) {
                return;
            }

            vm.BranchAvaliablePostcodes.length = 0;

            loadBranchPurchasePostcodes(data.entryId);
        });

        activate();
    }
})();