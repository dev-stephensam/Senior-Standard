(function () {
    angular.module("River").requires.push('angularUtils.directives.dirPagination');
    angular.module("River").requires.push('ngQuill');
    angular.module("River").requires.push('checklist-model');
    angular.module("River").requires.push('ngFileUpload');

    angular.module("River").service('MemberService', memberService);
    angular.module("River").controller('specialistDirectoryCtrl', specialistDirectoryCtrl);
    angular.module("River").controller('enhancedSpecialistDirectoryCtrl', enhancedSpecialistDirectoryCtrl);

    memberService.$inject = ['$q', '$http'];
    specialistDirectoryCtrl.$inject = ['$q', '$scope', '$http', '$timeout', 'Upload', 'MemberService'];
    enhancedSpecialistDirectoryCtrl.$inject = ['$q', '$scope', '$http', '$timeout', 'Upload', 'MemberService'];

    function specialistDirectoryCtrl($q, $scope, $http, $timeout, Upload, memberService) {
        var vm = this;
        vm.ContentLoading = false;
        vm.ContentLoaded = false;
        vm.ContentLoadingMessage = '';
        vm.PostcodeError = false;
        vm.CanEditProfile = false;
        vm.Postcodes = [];
        vm.Branches = [];
        vm.Data = null;
        vm.ShowControls = false;
        vm.DataCopy = null;
        vm.BranchDetailsArray = [];

        vm.Save = save;

        vm.IsPageValid = isPageValid;
        vm.PostcodeValidation = postcodeValidation;
        function activate() {
            showMessageOverlay('Loading Company Profile ...');
            vm.ContentLoading = true;
            vm.ContentLoaded = false;
            getPurchasedPostcodes();
            memberService.getMemberProfile()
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
                    }
                    vm.SelectedBranch = vm.Data = vm.Branches[0];

                    vm.Data = response.data;

                    vm.ContentLoaded = true;
                    vm.CanEditProfile = vm.ContentLoaded && vm.Data && hasMainMemberRole;
                }, function (response) {
                    vm.ContentLoadingMessage = response.data;
                })
                .finally(function () {
                    hideMessageOverlay();
                    vm.ContentLoading = false;
                });
        }

        function getPurchasedPostcodes() {
            return $http.get('/api/pca-directory/purchased-postcodes')
                .then(function (response) {
                    vm.Postcodes = response.data;
                });
        }

        function isPageValid() {
            var results = true;
            if (vm.PostcodeError) {
                results = false;
            }
            if (!vm.ApproveChanges) {
                Swal.fire({
                    //position: 'top-end',
                    icon: 'warning',
                    title: '',
                    text: 'Please tick the box in the "Acknowledgement" section to save your changes',
                    showConfirmButton: false
                });

                results = false;
            }
            return results;
        }

        function loadBranchDetails(branch) {
            showMessageOverlay("Loading...");
            return $http.get('/api/pca-directory/branch-member-data' + (branch.entryId ? '?entryId=' + branch.entryId : ''))
                .then(function (response) {
                    vm.Data = response.data;
                    vm.DataCopy = angular.extend({}, vm.Data);
                    hideMessageOverlay();
                })
        }
        function loadBranch(branch) {
            return $http.get('/api/pca-directory/branch-member-data' + (branch.entryId ? '?entryId=' + branch.entryId : ''));
        }

        function removeDuplicates(originalArray, prop) {
            var newArray = [];
            var lookupObject = {};

            for (var i in originalArray) {
                lookupObject[originalArray[i][prop]] = originalArray[i];
            }

            for (i in lookupObject) {
                newArray.push(lookupObject[i]);
            }
            return newArray;
        }

        //#region Validation
        function postcodeValidation() {
            var postcode = vm.Data.Data['Postcode'];
            postcode = postcode.toUpperCase();
            var postcodeRegex = new RegExp("(GIR 0AA)|((([ABCDEFGHIJKLMNOPRSTUWYZ][0-9][0-9]?)|(([ABCDEFGHIJKLMNOPRSTUWYZ][ABCDEFGHKLMNOPQRSTUVWXY][0-9][0-9]?)|(([ABCDEFGHIJKLMNOPRSTUWYZ][0-9][ABCDEFGHJKSTUW])|([ABCDEFGHIJKLMNOPRSTUWYZ][ABCDEFGHKLMNOPQRSTUVWXY][0-9][ABEHMNPRVWXY])))) [0-9][ABDEFGHJLNPQRSTUWXYZ]{2})$");
            if (postcodeRegex.test(postcode)) {
                vm.PostcodeError = false;
            }
            else {
                vm.PostcodeError = true;
            }
        }

        function save() {
            if (!vm.IsPageValid()) {
                return;
            }
            vm.Action = true;
            showMessageOverlay('Updating Directory.....');

            vm.Progress = 'Saving Form';
            var branches = removeDuplicates(vm.Data.branches, "entryId");
            branches = branches.shift();
            vm.Data.branches = branches;

            var postData = angular.extend({}, vm.Data);

            memberService.saveBranch(postData)
                .then((resp) => {
                    if (resp.data.Code == 700) {
                        vm.Message = resp.data.Message;
                    }
                    else if (resp.data.Code == 200) {
                        var msg = 'Update submitted for approval';

                        Swal.fire({
                            position: 'top-end',
                            icon: 'success',
                            title: msg,
                            showConfirmButton: false,
                            timer: 2500
                        });
                    }
                })
                .then(function (response) {
                    vm.Action = false;
                })
                .finally(function () {
                    hideMessageOverlay();
                    window.location.reload();

                    // Scroll to the top of the page
                    window.scrollTo(0, 0);
                });
        }
        //#endregion

        $scope.$watch('vm.SelectedBranch', function (data, oldData) {

            if (!data) {
                return;
            }
            if (oldData && data.entryId === oldData.entryId) {
                return;
            }

            loadBranchDetails(data);
        });

        $scope.$watch(function () {
            if (!vm.Data) {
                return;
            }

            if (!vm.DataCopy) {
                vm.DataCopy = angular.extend({}, vm.Data);
            }

            var result = angular.equals(vm.Data, vm.DataCopy);

            if (!result) {
                vm.ShowControls = true;
            }
        })

        activate();
    }

    function enhancedSpecialistDirectoryCtrl($q, $scope, $http, $timeout, Upload, memberService) {
        var vm = this;
        vm.ContentLoading = false;
        vm.ContentLoaded = false;
        vm.ContentLoadingMessage = '';
        vm.PostcodeError = false;
        vm.CanEditProfile = false;
        vm.Postcodes = [];
        vm.Branches = [];

        vm.Save = save;
        vm.RemoveFile = removeFile;
        vm.UploadFile = uploadFile;
        vm.ClearFile = clearFile;
        vm.RemoveLogoFile = removeLogoFile;
        vm.ClearLogoFile = clearLogoFile;
        vm.ClearMediaFiles = clearMediaFiles;
        vm.RemoveMediaFile = removeMediaFile;
        vm.SetProfileImage = setProfileImage;
        vm.IsPageValid = isPageValid;
        vm.PostcodeValidation = postcodeValidation;
        vm.BuyEnhanced = buyEnhanced;
        vm.ImageUpload = imageUpload;
        vm.ShowControls = false;
        vm.DataCopy = null;

        function activate() {
            showMessageOverlay('Loading Company Profile ...');
            vm.ContentLoading = true;
            vm.ContentLoaded = false;
            getPurchasedPostcodes();
            memberService.getMemberProfile()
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
                    }
                    vm.SelectedBranch = vm.Data = vm.Branches[0];

                    vm.Data = response.data;
                    //vm.Data.PrimaryImageUrl = window.location.origin + vm.Data.primaryImageUrl;
                    if (vm.Data.primaryImageUrl == null) {
                        vm.Data.primaryImageUrl = null;
                    }

                    vm.ContentLoaded = true;
                    vm.CanEditProfile = vm.ContentLoaded && vm.Data && hasMainMemberRole;

                }, function (response) {
                    vm.ContentLoadingMessage = response.data;
                })
                .finally(function () {
                    hideMessageOverlay();
                    vm.ContentLoading = false;
                });
        }

        function getPurchasedPostcodes() {
            return $http.get('/api/pca-directory/purchased-postcodes')
                .then(function (response) {
                    vm.Postcodes = response.data;
                });
        }

        function removeFile(file) {
            if (vm.Data.PrimaryImageUrl) {
                delete vm.Data.PrimaryImageUrl;
            }
        }

        function clearFile() {
            if (vm.SelectedFile) {
                vm.SelectedFile = null;
            }
        }
        function loadBranch(branch) {
            return $http.get('/api/pca-directory/branch-member-data' + (branch.entryId ? '?entryId=' + branch.entryId : ''));
        }

        function removeLogoFile(file) {
            if (vm.Data.Data['Company logo']) {
                delete vm.Data.Data['Company logo'];
            }
        }

        function clearLogoFile() {
            if (vm.SelectedLogoFile) {
                vm.SelectedLogoFile = null;
            }
        }

        function buyEnhanced() {
            if (!vm.SelectedBranch) {
                Swal.fire({
                    //position: 'top-end',
                    icon: 'warning',
                    title: '',
                    text: 'Please select the branch that you would like to enhance',
                    showConfirmButton: false
                });
                return;
            }

            if (vm.SelectedBranch.enhanced) {
                Swal.fire({
                    //position: 'top-end',
                    icon: 'warning',
                    title: '',
                    text: 'The selected branch is already enhanced',
                    showConfirmButton: false
                });
                return;
            }

            showMessageOverlay('Adding to cart...');
            var itemCost = 80;
            var userEmail = vm.SelectedBranch.email;
            var description = vm.SelectedBranch.companyName + " - " + 'Enhanced Listing';
            var purchaseCartItem = [];

            //item.itemId || (index + 1),
            //purchaseCartItem.push(new CartItem(vm.SelectedBranch.entryId, vm.Data.entryId, "Enhanced Listing", description, itemCost, 0.2, 1, 0, 0, false, vm.Data.entryId));
            //cartService.addItemsToCart(purchaseCartItem).then(() => hideMessageOverlay());
        }

        function setProfileImage(file) {
            vm.uploadedFile = file;
        }

        function uploadFile() {
            var def = $q.defer();
            if (vm.SelectedFile) {
                debugger;
                Upload.upload({
                    url: '/api/mediafile/members/logo',
                    data: {
                        file: vm.SelectedFile,
                        'fileName': vm.Data.Name
                    }
                })
                    .then(function (resp) {
                        // console.log('Success ' + resp.config.data.file.name + 'uploaded. Response: ' + resp.data);
                        vm.Data.primaryImageUrl = resp.data[0].PrimaryImageUrl;
                        clearFile();
                        def.resolve();
                    }, function (resp) {
                        def.reject(resp.status);
                        alert('Error status: ' + resp.status);
                    }, function (evt) {
                        var progressPercentage = parseInt(100.0 * evt.loaded / evt.total);
                        // console.log('progress: ' + progressPercentage + '% ');
                    })
                    ;
            }
            else {
                def.resolve();
            }
            return def.promise;
        }

        function clearMediaFiles() {
            if (vm.SelectedMediaFiles) {
                delete vm.SelectedMediaFiles;
            }
        }

        function removeMediaFile(file) {
            var foundFile = vm.Data.Files.indexOf(file);

            if (foundFile >= 0) {
                vm.Data.Files.splice(foundFile, 1);
            }
        }

        function isPageValid() {
            var results = true;
            if (vm.PostcodeError) {
                results = false;
            }
            if (!vm.ApproveChanges) {
                Swal.fire({
                    //position: 'top-end',
                    icon: 'warning',
                    title: '',
                    text: 'Please tick the box in the "Acknowledgement" section to save your changes',
                    showConfirmButton: false
                });

                results = false;
            }
            return results;
        }

        function loadBranchDetails(branch) {
            showMessageOverlay("Loading...");
            return $http.get('/api/pca-directory/branch-member-data' + (branch.entryId ? '?entryId=' + branch.entryId : ''))
                .then(function (response) {
                    vm.Data = response.data;
                    if (vm.Data.primaryImageUrl == null) {
                        vm.Data.primaryImageUrl = null;
                    }
                    vm.Data.awaitingApprovalCheck = vm.Data.awaitingApproval === "1" ? true : false;
                    vm.DataCopy = angular.extend({}, vm.Data);
                    hideMessageOverlay();
                })
        }

        function imageUpload(image) {
            debugger;
            if (image.size > 324000) {
                alert("Please make sure your uploaded image is between 360 x 300");
                clearFile();
            }
            showMessageOverlay('Uploading Logo.....');
            uploadFile()
                .then(function (files) {
                    debugger;
                    angular.forEach(files, function (file) {
                        vm.Data.Files.push(file);
                        //  vm.Data.Files.splice(vm.Data.Files.length, 0, files);
                    });
                    vm.Progress = 'Saving Form';
                    var branches = removeDuplicates(vm.Data.branches, "entryId");
                    branches = branches.slice(1);
                    vm.Data.branches = branches;
                    var postData = angular.extend({}, vm.Data);
                    return $http.post('/api/pca-directory/update-dirrecord', postData)
                        .then((resp) => {
                            if (resp.data.Code == 700) {
                                vm.Message = resp.data.Message;
                            }
                            else if (resp.data.Code == 200) {
                            }
                            window.location.reload();

                            // Scroll to the top of the page
                            window.scrollTo(0, 0);
                        });
                })
        }

        function removeDuplicates(originalArray, prop) {
            var newArray = [];
            var lookupObject = {};

            for (var i in originalArray) {
                lookupObject[originalArray[i][prop]] = originalArray[i];
            }

            for (i in lookupObject) {
                newArray.push(lookupObject[i]);
            }
            return newArray;
        }

        function save() {
            if (!vm.IsPageValid()) {
                return;
            }
            vm.Action = true;
            showMessageOverlay('Updating Directory.....');
            vm.Progress = 'Uploading Image';
            debugger;
            uploadFile()
                .then(function (files) {
                    angular.forEach(files, function (file) {
                        vm.Data.Files.push(file);
                        //  vm.Data.Files.splice(vm.Data.Files.length, 0, files);
                    });
                    vm.Progress = 'Saving Form';
                    var branches = removeDuplicates(vm.Data.branches, "entryId");
                    branches = branches.slice(1);
                    vm.Data.branches = branches;
                    var postData = angular.extend({}, vm.Data);

                    return $http.post('/api/pca-directory/update-dirrecord', postData)
                        .then((resp) => {
                            if (resp.data.Code == 700) {
                                vm.Message = resp.data.Message;
                            }
                            else if (resp.data.Code == 200) {
                                var msg = 'Update submitted for approval';

                                Swal.fire({
                                    position: 'top-end',
                                    icon: 'success',
                                    title: msg,
                                    showConfirmButton: false,
                                    timer: 2500
                                });
                            }
                            window.location.reload();

                            // Scroll to the top of the page
                            window.scrollTo(0, 0);
                        });
                })
                .then(function (response) {
                    vm.Action = false;
                })
                .finally(function () {
                    hideMessageOverlay()
                });

        }

        function fileNameCheck(filename) {
            var format = /[@#$%^&\\\[\]{};|\/]/;
            var results = false;

            if (format.test(filename)) {
                alert("File Name is INVALID. Please remove following characters from the name of the file name and try again: [ @ # $ % ^ & \ [ ] { } ; | \ / ]");
            }
            else {
                results = true;
            }
            return results;
        }

        //#region Validation
        function postcodeValidation() {
            var postcode = vm.Data.Data['Postcode'];
            postcode = postcode.toUpperCase();
            var postcodeRegex = new RegExp("(GIR 0AA)|((([ABCDEFGHIJKLMNOPRSTUWYZ][0-9][0-9]?)|(([ABCDEFGHIJKLMNOPRSTUWYZ][ABCDEFGHKLMNOPQRSTUVWXY][0-9][0-9]?)|(([ABCDEFGHIJKLMNOPRSTUWYZ][0-9][ABCDEFGHJKSTUW])|([ABCDEFGHIJKLMNOPRSTUWYZ][ABCDEFGHKLMNOPQRSTUVWXY][0-9][ABEHMNPRVWXY])))) [0-9][ABDEFGHJLNPQRSTUWXYZ]{2})$");
            if (postcodeRegex.test(postcode)) {
                vm.PostcodeError = false;
            }
            else {
                vm.PostcodeError = true;
            }
        }
        //#endregion

        //$scope.$watch(function () { return vm.GeoLocation; }, placeChanged);

        $scope.$watch('vm.SelectedMediaFiles', function () {
            if (vm.SelectedMediaFiles == null || vm.SelectedMediaFiles[0] == null || vm.SelectedMediaFiles[0].name == null) {
                return;
            }
            else {
                var filename = vm.SelectedMediaFiles[0].name;
                if (!fileNameCheck(filename)) {
                    clearMediaFiles();
                }
            }
        });

        $scope.$watch('vm.SelectedLogoFile', function () {
            if (vm.SelectedLogoFile == null || vm.SelectedLogoFile.name == null) {
                return;
            }
            else {
                var filename = vm.SelectedLogoFile.name;
                if (!fileNameCheck(filename)) {
                    clearLogoFile();
                }
            }
        });

        $scope.$watch('vm.SelectedFile', function () {
            if (vm.SelectedFile == null || vm.SelectedFile.name == null) {
                return;
            }
            else {
                var filename = vm.SelectedFile.name;
                if (!fileNameCheck(filename)) {
                    clearFile();
                }
            }
        });

        $scope.$watch('vm.SelectedBranch', function () {
            if (!vm.Data) {
                return;
            }
            if (vm.Data.entryId == vm.SelectedBranch.entryId) {
                return;
            }

            loadBranchDetails(vm.SelectedBranch);
        });

        $scope.$watch(function () {
            if (!vm.Data) {
                return;
            }

            if (!vm.DataCopy) {
                vm.DataCopy = angular.extend({}, vm.Data);
            }

            var result = angular.equals(vm.Data, vm.DataCopy);

            if (!result) {
                vm.ShowControls = true;
            }
        })

        activate();
    }

    function memberService($q, $http) {
        return {
            getMemberProfile: getMemberProfile,
            getMemberBranches: getMemberBranches,
            saveBranch: saveBranch
        }

        function getMemberProfile() {
            return $http.get('/api/pca-directory/member-listing');
        }

        function getMemberBranches() {
            return $http.get('/api/pca-directory/member-branches');
        }

        function saveBranch(postData) {
            return $http.post('/api/pca-directory/update-dirrecord', postData);
        }
    }
})();