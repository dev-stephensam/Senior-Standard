(function () {
    angular.module('River').controller('manageCompanyDirectoryCtrl', manageCompanyDirectoryCtrl);
    angular.module('River').requires.push('checklist-model');
    angular.module('River').requires.push('ngFileUpload');

    manageCompanyDirectoryCtrl.$inject = ['$document', '$q', '$filter', '$window', '$scope', '$http', '$timeout', 'Upload', 'CartService'];

    function manageCompanyDirectoryCtrl($document, $q, $filter, $window, $scope, $http, $timeout, Upload, cartService) {
        var vm = this;
        vm.Working = null;
        vm.Save = save;
        vm.RemoveFile = removeFile;
        vm.UploadFile = uploadFile;
        vm.ClearFile = clearFile;
        vm.RemoveLogoFile = removeLogoFile;
        vm.ClearLogoFile = clearLogoFile;
        vm.ClearMediaFiles = clearMediaFiles;
        vm.RemoveMediaFile = removeMediaFile;
        vm.IsPageValid = isPageValid;
        vm.BuyEnhanced = BuyEnhanced;

        function activate() {
            showMessageOverlay('Loading Directory ...');

            $http.get('/api/pca-directory/all-specialist').then(function (response) {
                if (response.data.length === 1) {
                    getCompany(response.data[0].ListingEntryId).then(function () { hideMessageOverlay(); });
                } else {
                    vm.Editable = response.data;
                }
            });
        }

        function getCompany(id) {
            return $http.get('/api/pca-directory/' + id).then(function (response) {
                vm.Data = response.data.ListingProfile;
                vm.Data.Data['CompanyType'] = vm.Data.Data['Type of Company'] ? JSON.parse(vm.Data.Data['Type of Company']) : [];
                vm.Data.Data['Skills'] = vm.Data.Data['Skill'] ? JSON.parse(vm.Data.Data['Skill']) : [];

                vm.Data.EnhancedProfile = response.data.zohoExtract[0].enhancedProfile === "1" ? "True" : "False";
                vm.isEnhanced = vm.Data.EnhancedProfile;
                vm.ProfileType = vm.Data.EnhancedProfile == 'True' ? "Enhanced Profile" : "Basic Profile";

                if (vm.Data.Data['Company logo'] != null) {
                    vm.Data.Data['CompanyLogo'] = stripTags(vm.Data.Data['Company logo']);
                }

                if (vm.Data.PrimaryImageUrl != null && vm.Data.PrimaryImageUrl.length > 0) {
                    var ar = vm.Data.PrimaryImageUrl.split('?');
                    var NewPrimaryImageUrl = ar[0];
                    vm.Data.PrimaryImageUrl = NewPrimaryImageUrl + '?v=' + Math.floor(Math.random() * 10000);
                }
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

        function BuyEnhanced() {
            showMessageOverlay('Adding to cart...');
            var itemCost = 200;
            var userEmail = vm.Data.Data.Email;
            var description = 'Enhanced Listing';
            var purchaseCartItem = [];
            debugger
            //item.itemId || (index + 1),
            purchaseCartItem.push(new CartItem(vm.Data.ListingEntryId, vm.Data.ListingEntryId, "Enhanced Listing", description, itemCost, 0, 1, 0, 0, false, userEmail));

            cartService.addItemsToCart(purchaseCartItem).then(() => hideMessageOverlay());
        }


        function uploadFile() {
            var def = $q.defer();
            if (vm.SelectedFile) {
                Upload
                    .upload({
                        url: '/api/mediafile/members/logo',
                        data: { file: vm.SelectedFile, 'fileName': vm.Data.Name }
                    })
                    .then(function (resp) {
                        // console.log('Success ' + resp.config.data.file.name + 'uploaded. Response: ' + resp.data);
                        vm.Data.PrimaryImageUrl = resp.data;
                        clearFile();
                        def.resolve();
                    }, function (resp) {
                        def.reject(resp.status);
                        console.log('Error status: ' + resp.status);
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
            return vm.ApproveChanges;
        }

        function save() {
            if (!vm.IsPageValid()) {
                return;
            }
            if (vm.Working) {
                return;
            }

            vm.Action = true;
            vm.Working = true;
            showMessageOverlay('Updating Directory.....');
            vm.Progress = 'Uploading Image';
            uploadFile()
                .then(function (files) {
                    angular.forEach(files, function (file) {
                        vm.Data.Files.push(file);
                    });
                    vm.Progress = 'Saving Form';
                    var postData = angular.extend({}, vm.Data);
                    postData.Data['Type of Company'] = vm.Data.Data['CompanyType'] ? JSON.stringify(vm.Data.Data['CompanyType']) : "[]";
                    postData.Data['Skill'] = vm.Data.Data['Skills'] ? JSON.stringify(vm.Data.Data['Skills']) : "[]";

                    return $http.post('/api/pca-directory/update-dirrecord', postData)
                        .then((resp) => {
                            if (resp.data.Code == 700) {
                                vm.Message = resp.data.Message;
                            }
                            else if (resp.data.Code == 200) {
                                vm.Message = resp.data.Message;
                            }
                        });
                })
                .then(function (response) {
                    vm.Action = false;
                    vm.Working = false;
                    hideMessageOverlay();
                })
                .finally(function () {
                    delete vm.Progress;
                    $timeout(function () {
                        vm.Working = null;
                    }, 3000);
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

        activate();
    }
})();